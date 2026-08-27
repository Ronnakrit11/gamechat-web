"use client"

import * as React from "react"
import { Send, Loader2, Users, CheckCircle, XCircle, Code, Type, History, MessageSquare, Clock, Facebook, MessageCircle, AlertTriangle, ImagePlus, X, LayoutTemplate } from "lucide-react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  tagApi,
  lineAccountApi,
  facebookPageApi,
  whatsappAccountApi,
  wahaApi,
  telegramAccountApi,
  broadcastApi,
  inboxApi,
  type Tag,
  type LineAccount,
  type BroadcastChannelType,
  type BroadcastResult,
  type BroadcastHistory,
  type BroadcastAudienceMember,
  type LineAccountQuota,
} from "@/lib/api"
import { toast } from "sonner"

interface AccountOption {
  id: string
  name: string
}

type MessageComposerMode = "text" | "template" | "flex"

// LINE has no native "generic template" API — instead we build a Flex Message
// bubble (image + title + subtitle + button) from the same simple fields used
// for Facebook's template card, so both platforms share one "pretty card" UI.
function buildLineFlexBubble(imageUrl: string, title: string, subtitle: string, buttonText: string, buttonUrl: string) {
  const bodyContents: Record<string, unknown>[] = [
    { type: "text", text: title || " ", weight: "bold", size: "lg", wrap: true },
  ]
  if (subtitle) {
    bodyContents.push({ type: "text", text: subtitle, size: "sm", color: "#666666", wrap: true, margin: "md" })
  }

  const bubble: Record<string, unknown> = {
    type: "bubble",
    body: {
      type: "box",
      layout: "vertical",
      contents: bodyContents,
    },
  }

  if (imageUrl) {
    bubble.hero = {
      type: "image",
      url: imageUrl,
      size: "full",
      aspectRatio: "20:13",
      aspectMode: "cover",
    }
  }

  if (buttonText && buttonUrl) {
    bubble.footer = {
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "button",
          style: "primary",
          action: { type: "uri", label: buttonText.slice(0, 20), uri: buttonUrl },
        },
      ],
    }
  }

  return JSON.stringify(bubble)
}

const PLATFORMS: { key: BroadcastChannelType; label: string; icon: React.ElementType; accountLabel: string }[] = [
  { key: "line", label: "LINE OA", icon: MessageSquare, accountLabel: "เลือก LINE OA" },
  { key: "facebook", label: "Facebook", icon: Facebook, accountLabel: "เลือกเพจ Facebook" },
  { key: "whatsapp", label: "WhatsApp", icon: MessageCircle, accountLabel: "เลือกบัญชี WhatsApp" },
  { key: "telegram", label: "Telegram", icon: Send, accountLabel: "เลือกบอท Telegram" },
]

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatNumber(num: number): string {
  if (num < 0) return "Unlimited"
  return num.toLocaleString()
}

function formatHoursRemaining(hoursSince?: number): string {
  if (hoursSince === undefined) return "-"
  const remaining = 24 - hoursSince
  if (remaining <= 0) return "เกิน 24 ชม.แล้ว"
  if (remaining < 1) return `เหลือ ${Math.round(remaining * 60)} นาที`
  return `เหลือ ${remaining.toFixed(1)} ชม.`
}

export default function BroadcastPage() {
  const [platform, setPlatform] = React.useState<BroadcastChannelType>("line")

  const [tags, setTags] = React.useState<Tag[]>([])
  const [lineAccounts, setLineAccounts] = React.useState<AccountOption[]>([])
  const [facebookAccounts, setFacebookAccounts] = React.useState<AccountOption[]>([])
  const [whatsappAccounts, setWhatsappAccounts] = React.useState<AccountOption[]>([])
  const [telegramAccounts, setTelegramAccounts] = React.useState<AccountOption[]>([])

  const [selectedTagId, setSelectedTagId] = React.useState("")
  const [selectedAccountId, setSelectedAccountId] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [messageType, setMessageType] = React.useState<MessageComposerMode>("text")
  const [flexJson, setFlexJson] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)
  const [result, setResult] = React.useState<BroadcastResult | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [jsonError, setJsonError] = React.useState<string | null>(null)

  // Attached image — shared by plain text mode (extra image message) and
  // template/card mode (the card's picture)
  const [imageUrl, setImageUrl] = React.useState("")
  const [isUploadingImage, setIsUploadingImage] = React.useState(false)
  const imageInputRef = React.useRef<HTMLInputElement>(null)

  // Template/card mode fields (Facebook generic template card / LINE flex bubble)
  const [templateTitle, setTemplateTitle] = React.useState("")
  const [templateSubtitle, setTemplateSubtitle] = React.useState("")
  const [templateButtonText, setTemplateButtonText] = React.useState("")
  const [templateButtonUrl, setTemplateButtonUrl] = React.useState("")

  // Audience preview (who we can actually reach — matters most for Facebook's 24h window)
  const [audience, setAudience] = React.useState<BroadcastAudienceMember[]>([])
  const [audienceLoading, setAudienceLoading] = React.useState(false)

  // History and Quota state
  const [activeTab, setActiveTab] = React.useState("send")
  const [history, setHistory] = React.useState<BroadcastHistory[]>([])
  const [historyTotal, setHistoryTotal] = React.useState(0)
  const [historyLoading, setHistoryLoading] = React.useState(false)
  const [quotas, setQuotas] = React.useState<LineAccountQuota[]>([])
  const [quotasLoading, setQuotasLoading] = React.useState(false)
  const [historyFilterAccount, setHistoryFilterAccount] = React.useState("all")

  const currentPlatformMeta = PLATFORMS.find((p) => p.key === platform)!

  const accountsForPlatform = React.useMemo<AccountOption[]>(() => {
    switch (platform) {
      case "line":
        return lineAccounts
      case "facebook":
        return facebookAccounts
      case "whatsapp":
        return whatsappAccounts
      case "telegram":
        return telegramAccounts
    }
  }, [platform, lineAccounts, facebookAccounts, whatsappAccounts, telegramAccounts])

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const [tagsRes, lineRes, fbRes, waRes, wahaRes, tgRes] = await Promise.all([
        tagApi.list(),
        lineAccountApi.list(),
        facebookPageApi.list(),
        whatsappAccountApi.list(),
        wahaApi.list(),
        telegramAccountApi.list(),
      ])

      if (tagsRes.data) setTags(tagsRes.data)

      const lineList: LineAccount[] = lineRes.data || []
      setLineAccounts(lineList.map((a) => ({ id: a.id, name: a.name })))
      if (lineList.length > 0) setSelectedAccountId(lineList[0].id)

      setFacebookAccounts((fbRes.data || []).map((a) => ({ id: a.id, name: a.name })))
      setWhatsappAccounts([
        ...(waRes.data || []).map((a) => ({ id: a.id, name: a.name })),
        ...(wahaRes.data || []).map((a) => ({ id: a.id, name: a.name })),
      ])
      setTelegramAccounts((tgRes.data || []).map((a) => ({ id: a.id, name: a.name })))

      setIsLoading(false)
    }
    fetchData()

    // Fetch LINE quotas in background (non-blocking)
    const fetchQuotasBackground = async () => {
      setQuotasLoading(true)
      const quotasResponse = await broadcastApi.getQuotas()
      if (quotasResponse.data) {
        setQuotas(quotasResponse.data)
      }
      setQuotasLoading(false)
    }
    fetchQuotasBackground()
  }, [])

  // Reset the selected account + result when switching platform
  React.useEffect(() => {
    setSelectedAccountId(accountsForPlatform[0]?.id || "")
    setResult(null)
    setAudience([])
    setHistoryFilterAccount("all")
    // "flex" only exists for LINE, "template" only for LINE/Facebook — drop back to
    // plain text if the current mode isn't available on the newly selected platform
    if (platform === "whatsapp" || platform === "telegram") {
      setMessageType("text")
    } else if (platform === "facebook" && messageType === "flex") {
      setMessageType("text")
    }
  }, [platform]) // eslint-disable-line react-hooks/exhaustive-deps

  // Fetch history when tab changes or filter changes
  React.useEffect(() => {
    if (activeTab === "history") {
      fetchHistory()
    }
  }, [activeTab, historyFilterAccount, platform]) // eslint-disable-line react-hooks/exhaustive-deps

  // Audience preview: fetch whenever tag/account/platform changes (skip for LINE — no reachability restriction there)
  React.useEffect(() => {
    if (platform === "line" || !selectedTagId || !selectedAccountId) {
      setAudience([])
      return
    }
    let cancelled = false
    setAudienceLoading(true)
    broadcastApi
      .getAudience({ tagId: selectedTagId, channelType: platform, channelId: selectedAccountId })
      .then((res) => {
        if (!cancelled) setAudience(res.data?.members || [])
      })
      .finally(() => {
        if (!cancelled) setAudienceLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [platform, selectedTagId, selectedAccountId])

  const fetchHistory = async () => {
    setHistoryLoading(true)
    const params: { lineAccountId?: string; channelType?: BroadcastChannelType; channelId?: string; limit: number } = { limit: 50 }
    if (historyFilterAccount !== "all") {
      if (platform === "line") {
        params.lineAccountId = historyFilterAccount
      } else {
        params.channelType = platform
        params.channelId = historyFilterAccount
      }
    }
    const response = await broadcastApi.getHistory(params)
    if (response.data) {
      setHistory(response.data.history || [])
      setHistoryTotal(response.data.total)
    }
    setHistoryLoading(false)
  }

  const fetchQuotas = async () => {
    setQuotasLoading(true)
    const response = await broadcastApi.getQuotas()
    if (response.data) {
      setQuotas(response.data)
    }
    setQuotasLoading(false)
  }

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพเท่านั้น")
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("ไฟล์ใหญ่เกินไป (สูงสุด 10MB)")
      return
    }

    setIsUploadingImage(true)
    const response = await inboxApi.uploadImage(file)
    setIsUploadingImage(false)

    if (response.error || !response.data?.url) {
      toast.error("อัพโหลดรูปภาพไม่สำเร็จ: " + (response.error || ""))
      return
    }
    setImageUrl(response.data.url)
    if (imageInputRef.current) imageInputRef.current.value = ""
  }

  const renderImageAttacher = (label: string) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageSelect}
      />
      {imageUrl ? (
        <div className="relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt="แนบรูป" className="h-32 w-32 rounded-lg object-cover border" />
          <button
            type="button"
            onClick={() => setImageUrl("")}
            className="absolute -top-2 -right-2 rounded-full bg-red-500 text-white p-1 hover:bg-red-600"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => imageInputRef.current?.click()}
          disabled={isUploadingImage}
        >
          {isUploadingImage ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4 mr-2" />
          )}
          แนบรูปภาพ
        </Button>
      )}
    </div>
  )

  const renderTemplateFields = () => (
    <div className="space-y-4 rounded-lg border p-4">
      {renderImageAttacher("รูปภาพการ์ด")}

      <div className="space-y-2">
        <Label>หัวข้อ *</Label>
        <input
          type="text"
          placeholder="เช่น โปรโมชั่นพิเศษเดือนนี้!"
          value={templateTitle}
          onChange={(e) => setTemplateTitle(e.target.value)}
          maxLength={80}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-2">
        <Label>รายละเอียด (ถ้ามี)</Label>
        <Textarea
          placeholder="รายละเอียดเพิ่มเติมของโปรโมชั่น/ข่าวสาร..."
          value={templateSubtitle}
          onChange={(e) => setTemplateSubtitle(e.target.value)}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>ข้อความปุ่ม (ถ้ามี)</Label>
          <input
            type="text"
            placeholder="เช่น ดูรายละเอียด"
            value={templateButtonText}
            onChange={(e) => setTemplateButtonText(e.target.value)}
            maxLength={20}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
        <div className="space-y-2">
          <Label>ลิงก์ปุ่ม (ถ้ามี)</Label>
          <input
            type="text"
            placeholder="https://..."
            value={templateButtonUrl}
            onChange={(e) => setTemplateButtonUrl(e.target.value)}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        {platform === "line"
          ? "จะแสดงเป็นการ์ด LINE Flex Message พร้อมรูป หัวข้อ รายละเอียด และปุ่ม"
          : "จะแสดงเป็น Generic Template ของ Facebook Messenger พร้อมรูป หัวข้อ รายละเอียด และปุ่ม"}
      </p>
    </div>
  )

  const validateFlexJson = (json: string): boolean => {
    try {
      const parsed = JSON.parse(json)
      if (!parsed.type) {
        setJsonError("Flex JSON ต้องมี 'type' field (bubble หรือ carousel)")
        return false
      }
      setJsonError(null)
      return true
    } catch {
      setJsonError("JSON ไม่ถูกต้อง")
      return false
    }
  }

  const handleFlexJsonChange = (value: string) => {
    setFlexJson(value)
    if (value.trim()) {
      validateFlexJson(value)
    } else {
      setJsonError(null)
    }
  }

  const handleSend = async () => {
    if (!selectedTagId || !selectedAccountId) {
      toast.error(`กรุณาเลือก Tag และ${currentPlatformMeta.accountLabel.replace("เลือก", "")}`)
      return
    }

    if (messageType === "text" && !message.trim() && !imageUrl) {
      toast.error("กรุณากรอกข้อความ หรือแนบรูปภาพ")
      return
    }

    if (messageType === "flex") {
      if (!flexJson.trim()) {
        toast.error("กรุณากรอก Flex JSON")
        return
      }
      if (!validateFlexJson(flexJson)) {
        toast.error("Flex JSON ไม่ถูกต้อง")
        return
      }
    }

    if (messageType === "template") {
      if (!templateTitle.trim()) {
        toast.error("กรุณากรอกหัวข้อการ์ด")
        return
      }
      if (templateButtonUrl.trim() && !templateButtonText.trim()) {
        toast.error("กรุณากรอกข้อความปุ่ม")
        return
      }
    }

    setIsSending(true)
    setResult(null)

    try {
      const isLineTemplate = messageType === "template" && platform === "line"
      const effectiveMessageType = isLineTemplate ? "flex" : messageType
      const effectiveFlexJson = isLineTemplate
        ? buildLineFlexBubble(imageUrl, templateTitle.trim(), templateSubtitle.trim(), templateButtonText.trim(), templateButtonUrl.trim())
        : messageType === "flex"
        ? flexJson
        : undefined

      const response = await broadcastApi.send({
        tagId: selectedTagId,
        ...(platform === "line"
          ? { lineAccountId: selectedAccountId }
          : { channelType: platform, channelId: selectedAccountId }),
        message: messageType === "text" ? message.trim() : "",
        imageUrl: messageType !== "flex" ? imageUrl || undefined : undefined,
        messageType: effectiveMessageType,
        flexJson: effectiveFlexJson,
        ...(messageType === "template" && !isLineTemplate
          ? {
              templateTitle: templateTitle.trim(),
              templateSubtitle: templateSubtitle.trim() || undefined,
              templateButtonText: templateButtonText.trim() || undefined,
              templateButtonUrl: templateButtonUrl.trim() || undefined,
            }
          : {}),
      })

      if (response.error) {
        toast.error(response.error)
      } else if (response.data) {
        setResult(response.data)
        if (response.data.successCount > 0) {
          toast.success(`ส่งสำเร็จ ${response.data.successCount} คน`)
        }
        if (response.data.totalUsers === 0) {
          toast.warning("ไม่พบผู้ใช้ที่มี Tag นี้")
        }
        if (platform === "line") {
          fetchQuotas()
        }
        if (platform !== "line" && selectedTagId && selectedAccountId) {
          broadcastApi
            .getAudience({ tagId: selectedTagId, channelType: platform, channelId: selectedAccountId })
            .then((res) => setAudience(res.data?.members || []))
        }
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด")
    } finally {
      setIsSending(false)
    }
  }

  const selectedTag = tags.find((t) => t.id === selectedTagId)
  const eligibleCount = audience.filter((m) => m.eligible).length
  const ineligibleCount = audience.length - eligibleCount

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Broadcast</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Broadcast</h1>
            <p className="text-muted-foreground">ส่งข้อความถึงลูกค้าตาม Tag ที่เลือก แยกตามช่องทาง</p>
          </div>

          {/* Platform selector */}
          <div className="grid grid-cols-4 gap-2">
            {PLATFORMS.map((p) => {
              const Icon = p.icon
              return (
                <button
                  key={p.key}
                  onClick={() => setPlatform(p.key)}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                    platform === p.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-input text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {p.label}
                </button>
              )
            })}
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className={`grid w-full ${platform === "line" ? "grid-cols-3" : "grid-cols-2"}`}>
                <TabsTrigger value="send" className="gap-2">
                  <Send className="h-4 w-4" />
                  ส่ง Broadcast
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-2">
                  <History className="h-4 w-4" />
                  ประวัติ
                </TabsTrigger>
                {platform === "line" && (
                  <TabsTrigger value="quota" className="gap-2">
                    <MessageSquare className="h-4 w-4" />
                    Quota
                  </TabsTrigger>
                )}
              </TabsList>

              {/* Send Tab */}
              <TabsContent value="send" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>ส่งข้อความ Broadcast</CardTitle>
                    <CardDescription>เลือก Tag และ{currentPlatformMeta.accountLabel.replace("เลือก", "")}ที่ต้องการส่ง</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {platform === "facebook" && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                        <p className="text-xs">
                          Facebook Messenger อนุญาตให้ส่งข้อความถึงลูกค้าได้เฉพาะภายใน 24 ชั่วโมงหลังลูกค้าทักมาล่าสุด (นโยบายของ Meta)
                          ลูกค้าที่เกิน 24 ชม. จะถูกข้ามอัตโนมัติและไม่นับเป็นข้อความล้มเหลว
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>เลือก Tag</Label>
                        <Select value={selectedTagId} onValueChange={setSelectedTagId}>
                          <SelectTrigger>
                            <SelectValue placeholder="เลือก Tag" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">
                              <div className="flex items-center gap-2">
                                <Users className="w-3 h-3" />
                                ทุกคน (ไม่จำกัด Tag)
                              </div>
                            </SelectItem>
                            {tags.map((tag) => (
                              <SelectItem key={tag.id} value={tag.id}>
                                <div className="flex items-center gap-2">
                                  <span
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: tag.color }}
                                  />
                                  {tag.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>{currentPlatformMeta.accountLabel}</Label>
                        <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
                          <SelectTrigger>
                            <SelectValue placeholder={currentPlatformMeta.accountLabel} />
                          </SelectTrigger>
                          <SelectContent>
                            {accountsForPlatform.length === 0 ? (
                              <SelectItem value="none" disabled>ยังไม่มีบัญชีที่เชื่อมต่อ</SelectItem>
                            ) : (
                              accountsForPlatform.map((account) => (
                                <SelectItem key={account.id} value={account.id}>
                                  {account.name}
                                </SelectItem>
                              ))
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {selectedTagId === "all" ? (
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">จะส่งถึงลูกค้า<b>ทุกคน</b>ในบัญชีนี้ ไม่จำกัดว่ามี Tag หรือไม่</span>
                      </div>
                    ) : selectedTag ? (
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">
                          จะส่งถึงลูกค้าที่มี Tag{" "}
                          <span
                            className="px-1.5 py-0.5 rounded text-xs"
                            style={{ backgroundColor: `${selectedTag.color}20`, color: selectedTag.color }}
                          >
                            {selectedTag.name}
                          </span>
                        </span>
                      </div>
                    ) : null}

                    {/* Audience preview — who we can actually reach right now */}
                    {platform !== "line" && selectedTagId && selectedAccountId && (
                      <div className="rounded-lg border">
                        <div className="flex items-center justify-between p-3 border-b bg-muted/50">
                          <span className="text-sm font-medium">รายชื่อที่จะส่งถึง</span>
                          {audienceLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          ) : (
                            <div className="flex items-center gap-2 text-xs">
                              <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-200">
                                ส่งได้ {eligibleCount}
                              </Badge>
                              {platform === "facebook" && (
                                <Badge variant="outline" className="bg-red-500/10 text-red-700 border-red-200">
                                  เกิน 24 ชม. {ineligibleCount}
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                        {!audienceLoading && audience.length > 0 && (
                          <div className="max-h-64 overflow-y-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>ลูกค้า</TableHead>
                                  {platform === "facebook" && <TableHead>ทักล่าสุด</TableHead>}
                                  <TableHead className="text-right">สถานะ</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {audience.map((m) => (
                                  <TableRow key={m.conversationId}>
                                    <TableCell className="text-sm">{m.customerName || "ไม่ทราบชื่อ"}</TableCell>
                                    {platform === "facebook" && (
                                      <TableCell className="text-xs text-muted-foreground">
                                        {formatHoursRemaining(m.hoursSinceLastMessage)}
                                      </TableCell>
                                    )}
                                    <TableCell className="text-right">
                                      {m.eligible ? (
                                        <Badge variant="outline" className="bg-green-500/10 text-green-700 border-green-200">
                                          ส่งได้
                                        </Badge>
                                      ) : (
                                        <Badge variant="outline" className="bg-red-500/10 text-red-700 border-red-200">
                                          เกิน 24 ชม.
                                        </Badge>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                        {!audienceLoading && audience.length === 0 && (
                          <p className="p-3 text-xs text-muted-foreground">ไม่พบลูกค้าที่มี Tag นี้ในบัญชีนี้</p>
                        )}
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>ประเภทข้อความ</Label>
                      {platform === "line" || platform === "facebook" ? (
                        <Tabs value={messageType} onValueChange={(v) => setMessageType(v as MessageComposerMode)}>
                          <TabsList className={`grid w-full ${platform === "line" ? "grid-cols-3" : "grid-cols-2"}`}>
                            <TabsTrigger value="text" className="gap-2">
                              <Type className="h-4 w-4" />
                              ข้อความ
                            </TabsTrigger>
                            <TabsTrigger value="template" className="gap-2">
                              <LayoutTemplate className="h-4 w-4" />
                              การ์ดสวยๆ
                            </TabsTrigger>
                            {platform === "line" && (
                              <TabsTrigger value="flex" className="gap-2">
                                <Code className="h-4 w-4" />
                                Flex JSON
                              </TabsTrigger>
                            )}
                          </TabsList>
                          <TabsContent value="text" className="mt-4 space-y-3">
                            <Textarea
                              placeholder="พิมพ์ข้อความที่ต้องการส่ง..."
                              value={message}
                              onChange={(e) => setMessage(e.target.value)}
                              rows={5}
                            />
                            {renderImageAttacher("แนบรูปภาพ (ถ้ามี)")}
                          </TabsContent>
                          <TabsContent value="template" className="mt-4">
                            {renderTemplateFields()}
                          </TabsContent>
                          {platform === "line" && (
                            <TabsContent value="flex" className="mt-4 space-y-2">
                              <textarea
                                placeholder="วาง Flex Message JSON ที่นี่..."
                                value={flexJson}
                                onChange={(e) => handleFlexJsonChange(e.target.value)}
                                rows={15}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono text-xs resize-y min-h-[200px] max-h-[500px] overflow-auto"
                              />
                              {jsonError && (
                                <p className="text-sm text-red-500">{jsonError}</p>
                              )}
                              <p className="text-xs text-muted-foreground">
                                สร้าง Flex Message ได้ที่{" "}
                                <a
                                  href="https://developers.line.biz/flex-simulator/"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary underline"
                                >
                                  LINE Flex Message Simulator
                                </a>
                              </p>
                            </TabsContent>
                          )}
                        </Tabs>
                      ) : (
                        <div className="space-y-3">
                          <Textarea
                            placeholder="พิมพ์ข้อความที่ต้องการส่ง..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            rows={5}
                          />
                          {renderImageAttacher("แนบรูปภาพ (ถ้ามี)")}
                        </div>
                      )}
                    </div>

                    <Button
                      onClick={handleSend}
                      disabled={
                        isSending ||
                        !selectedTagId ||
                        !selectedAccountId ||
                        (messageType === "text" && !message.trim() && !imageUrl) ||
                        (messageType === "flex" && (!flexJson.trim() || !!jsonError)) ||
                        (messageType === "template" && !templateTitle.trim())
                      }
                      className="w-full"
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          กำลังส่ง...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          ส่ง Broadcast
                        </>
                      )}
                    </Button>

                    {result && (
                      <div className="p-4 bg-muted rounded-lg space-y-2">
                        <h4 className="font-medium">ผลการส่ง</h4>
                        <div className={`grid gap-4 text-center ${result.outsideWindowCount ? "grid-cols-4" : "grid-cols-3"}`}>
                          <div>
                            <p className="text-2xl font-bold">{result.totalUsers}</p>
                            <p className="text-xs text-muted-foreground">ทั้งหมด</p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-green-600">{result.successCount}</p>
                            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                              <CheckCircle className="h-3 w-3" /> สำเร็จ
                            </p>
                          </div>
                          <div>
                            <p className="text-2xl font-bold text-red-600">{result.failedCount}</p>
                            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                              <XCircle className="h-3 w-3" /> ล้มเหลว
                            </p>
                          </div>
                          {!!result.outsideWindowCount && (
                            <div>
                              <p className="text-2xl font-bold text-amber-600">{result.outsideWindowCount}</p>
                              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                                <AlertTriangle className="h-3 w-3" /> เกิน 24 ชม.
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* History Tab */}
              <TabsContent value="history" className="mt-6">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>ประวัติการ Broadcast</CardTitle>
                        <CardDescription>ทั้งหมด {historyTotal} รายการ</CardDescription>
                      </div>
                      <Select value={historyFilterAccount} onValueChange={setHistoryFilterAccount}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder={currentPlatformMeta.accountLabel} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">ทุกบัญชี</SelectItem>
                          {accountsForPlatform.map((account) => (
                            <SelectItem key={account.id} value={account.id}>
                              {account.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {historyLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : history.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <History className="h-12 w-12 mx-auto mb-2 opacity-50" />
                        <p>ยังไม่มีประวัติการ Broadcast</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>วันที่</TableHead>
                            <TableHead>บัญชี</TableHead>
                            <TableHead>Tag</TableHead>
                            <TableHead>ข้อความ</TableHead>
                            <TableHead className="text-center">ส่ง</TableHead>
                            <TableHead className="text-center">สำเร็จ</TableHead>
                            <TableHead className="text-center">ล้มเหลว</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {history.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {formatDate(item.createdAt)}
                                </div>
                              </TableCell>
                              <TableCell className="font-medium">{item.channelName || item.lineAccountName || "-"}</TableCell>
                              <TableCell>
                                <span
                                  className="px-2 py-0.5 rounded text-xs"
                                  style={{ backgroundColor: `${item.tagColor}20`, color: item.tagColor }}
                                >
                                  {item.tagName}
                                </span>
                              </TableCell>
                              <TableCell className="max-w-[200px] truncate text-sm">
                                {item.messageType === "flex"
                                  ? `[การ์ด] ${item.message || ""}`.trim()
                                  : item.messageType === "template"
                                  ? `[การ์ด] ${item.message || ""}`.trim()
                                  : item.message || (item.imageUrl ? "[รูปภาพ]" : "-")}
                              </TableCell>
                              <TableCell className="text-center">{item.totalUsers}</TableCell>
                              <TableCell className="text-center text-green-600">{item.successCount}</TableCell>
                              <TableCell className="text-center text-red-600">{item.failedCount}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Quota Tab (LINE only) */}
              {platform === "line" && (
                <TabsContent value="quota" className="mt-6">
                  <div className="grid gap-4">
                    {quotasLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : quotas.length === 0 ? (
                      <Card>
                        <CardContent className="py-8">
                          <div className="text-center text-muted-foreground">
                            <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                            <p>ไม่พบ LINE OA</p>
                          </div>
                        </CardContent>
                      </Card>
                    ) : (
                      quotas.map((quota) => {
                        const usagePercent = quota.totalQuota > 0
                          ? Math.min((quota.usedQuota / quota.totalQuota) * 100, 100)
                          : 0
                        const isLow = quota.totalQuota > 0 && quota.remaining < quota.totalQuota * 0.2
                        const isUnlimited = quota.totalQuota < 0

                        return (
                          <Card key={quota.id}>
                            <CardHeader className="pb-2">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-lg">{quota.name}</CardTitle>
                                <span className={`text-xs px-2 py-1 rounded ${
                                  quota.quotaType === "none" ? "bg-green-100 text-green-700" :
                                  quota.quotaType === "limited" ? "bg-blue-100 text-blue-700" :
                                  "bg-purple-100 text-purple-700"
                                }`}>
                                  {quota.quotaType === "none" ? "Free" :
                                   quota.quotaType === "limited" ? "Limited" : "Premium"}
                                </span>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="grid grid-cols-3 gap-4 text-center">
                                <div>
                                  <p className="text-2xl font-bold">{formatNumber(quota.totalQuota)}</p>
                                  <p className="text-xs text-muted-foreground">Quota ทั้งหมด/เดือน</p>
                                </div>
                                <div>
                                  <p className="text-2xl font-bold text-blue-600">{formatNumber(quota.usedQuota)}</p>
                                  <p className="text-xs text-muted-foreground">ใช้ไปแล้ว</p>
                                </div>
                                <div>
                                  <p className={`text-2xl font-bold ${isLow ? "text-red-600" : "text-green-600"}`}>
                                    {formatNumber(quota.remaining)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">เหลือ</p>
                                </div>
                              </div>

                              {!isUnlimited && (
                                <div className="space-y-1">
                                  <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>การใช้งาน</span>
                                    <span>{usagePercent.toFixed(1)}%</span>
                                  </div>
                                  <Progress
                                    value={usagePercent}
                                    className={`h-2 ${isLow ? "[&>div]:bg-red-500" : ""}`}
                                  />
                                </div>
                              )}

                              {isLow && !isUnlimited && (
                                <p className="text-xs text-red-600 flex items-center gap-1">
                                  <XCircle className="h-3 w-3" />
                                  Quota เหลือน้อยกว่า 20%
                                </p>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })
                    )}

                    <Card className="bg-muted/50">
                      <CardContent className="py-4">
                        <p className="text-xs text-muted-foreground">
                          * Quota จะถูกรีเซ็ตทุกวันที่ 1 ของเดือน ตามเวลา UTC
                          <br />
                          * ข้อมูลดึงจาก LINE Messaging API โดยตรง
                        </p>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>
              )}
            </Tabs>
          )}
        </div>
      </div>
    </>
  )
}
