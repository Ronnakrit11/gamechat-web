"use client"

import * as React from "react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Plus, Pencil, Trash2, MessageSquare, X, Zap, GitBranch, Copy } from "lucide-react"
import Link from "next/link"
import {
  greetingMessageApi,
  lineAccountApi,
  facebookPageApi,
  whatsappAccountApi,
  wahaApi,
  telegramAccountApi,
  instagramAccountApi,
  type GreetingMessage,
  type GreetingChannelType,
  type LineAccount,
  type FacebookPage,
  type WhatsAppAccount,
  type WAHAAccount,
  type TelegramAccount,
  type InstagramAccount,
} from "@/lib/api"

const CHANNEL_LABELS: Record<GreetingChannelType, string> = {
  line: "LINE",
  facebook: "Facebook",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
}

const CHANNEL_BADGE_CLASSES: Record<GreetingChannelType, string> = {
  line: "bg-green-500/10 text-green-700 border-green-200",
  facebook: "bg-blue-500/10 text-blue-700 border-blue-200",
  instagram: "bg-fuchsia-500/10 text-fuchsia-700 border-fuchsia-200",
  whatsapp: "bg-emerald-500/10 text-emerald-700 border-emerald-200",
  telegram: "bg-sky-500/10 text-sky-700 border-sky-200",
}

export default function GreetingMessagePage() {
  const [greetings, setGreetings] = React.useState<GreetingMessage[]>([])
  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [facebookPages, setFacebookPages] = React.useState<FacebookPage[]>([])
  const [whatsappAccounts, setWhatsappAccounts] = React.useState<WhatsAppAccount[]>([])
  const [wahaAccounts, setWahaAccounts] = React.useState<WAHAAccount[]>([])
  const [telegramAccounts, setTelegramAccounts] = React.useState<TelegramAccount[]>([])
  const [instagramAccounts, setInstagramAccounts] = React.useState<InstagramAccount[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingGreeting, setEditingGreeting] = React.useState<GreetingMessage | null>(null)

  // Form state
  const [formChannelType, setFormChannelType] = React.useState<GreetingChannelType>("line")
  const [formLineAccountId, setFormLineAccountId] = React.useState("")
  const [formFacebookPageId, setFormFacebookPageId] = React.useState("")
  const [formWhatsappAccountId, setFormWhatsappAccountId] = React.useState("")
  const [formWahaAccountId, setFormWahaAccountId] = React.useState("")
  const [formTelegramAccountId, setFormTelegramAccountId] = React.useState("")
  const [formInstagramAccountId, setFormInstagramAccountId] = React.useState("")
  const [formMessageText, setFormMessageText] = React.useState("")
  const [formImageUrl, setFormImageUrl] = React.useState("")
  const [formQuickReplies, setFormQuickReplies] = React.useState<string[]>([])
  const [newQuickReply, setNewQuickReply] = React.useState("")
  const [formCooldownMinutes, setFormCooldownMinutes] = React.useState(0)

  // Clone state
  const [isCloneDialogOpen, setIsCloneDialogOpen] = React.useState(false)
  const [cloneSourceId, setCloneSourceId] = React.useState("")
  const [cloneChannelType, setCloneChannelType] = React.useState<GreetingChannelType>("line")
  const [cloneTargetLineAccountId, setCloneTargetLineAccountId] = React.useState("")
  const [cloneTargetFacebookPageId, setCloneTargetFacebookPageId] = React.useState("")
  const [cloneTargetWhatsappAccountId, setCloneTargetWhatsappAccountId] = React.useState("")
  const [cloneTargetWahaAccountId, setCloneTargetWahaAccountId] = React.useState("")
  const [cloneTargetTelegramAccountId, setCloneTargetTelegramAccountId] = React.useState("")
  const [cloneTargetInstagramAccountId, setCloneTargetInstagramAccountId] = React.useState("")

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const [greetingsRes, accountsRes, pagesRes, whatsappRes, wahaRes, telegramRes, instagramRes] = await Promise.all([
        greetingMessageApi.list(),
        lineAccountApi.list(),
        facebookPageApi.list(),
        whatsappAccountApi.list(),
        wahaApi.list(),
        telegramAccountApi.list(),
        instagramAccountApi.list(),
      ])
      if (greetingsRes.data) setGreetings(greetingsRes.data)
      if (accountsRes.data) setLineAccounts(accountsRes.data)
      if (pagesRes.data) setFacebookPages(pagesRes.data)
      if (whatsappRes.data) setWhatsappAccounts(whatsappRes.data)
      if (wahaRes.data) setWahaAccounts(wahaRes.data)
      if (telegramRes.data) setTelegramAccounts(telegramRes.data)
      if (instagramRes.data) setInstagramAccounts(instagramRes.data)
    } catch (error) {
      console.error("Failed to fetch data:", error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    fetchData()
  }, [fetchData])

  const resetForm = () => {
    setFormChannelType("line")
    setFormLineAccountId("")
    setFormFacebookPageId("")
    setFormWhatsappAccountId("")
    setFormWahaAccountId("")
    setFormTelegramAccountId("")
    setFormInstagramAccountId("")
    setFormMessageText("")
    setFormImageUrl("")
    setFormQuickReplies([])
    setNewQuickReply("")
    setFormCooldownMinutes(0)
    setEditingGreeting(null)
  }

  const openCreateDialog = () => {
    resetForm()
    setIsDialogOpen(true)
  }

  const openEditDialog = (g: GreetingMessage) => {
    setEditingGreeting(g)
    setFormChannelType((g.channelType || "line") as GreetingChannelType)
    setFormLineAccountId(g.lineAccountId || "")
    setFormFacebookPageId(g.facebookPageId || "")
    setFormWhatsappAccountId(g.whatsappAccountId || "")
    setFormWahaAccountId(g.wahaAccountId || "")
    setFormTelegramAccountId(g.telegramAccountId || "")
    setFormInstagramAccountId(g.instagramAccountId || "")
    setFormMessageText(g.messageText)
    setFormImageUrl(g.imageUrl || "")
    setFormQuickReplies(g.quickReplies || [])
    setNewQuickReply("")
    setFormCooldownMinutes(g.cooldownMinutes || 0)
    setIsDialogOpen(true)
  }

  const addQuickReply = () => {
    const label = newQuickReply.trim()
    if (!label) return
    if (formQuickReplies.length >= 13) {
      toast.error("Quick Reply ได้สูงสุด 13 ปุ่ม")
      return
    }
    if (label.length > 20) {
      toast.error("ข้อความ Quick Reply ต้องไม่เกิน 20 ตัวอักษร")
      return
    }
    setFormQuickReplies([...formQuickReplies, label])
    setNewQuickReply("")
  }

  const removeQuickReply = (index: number) => {
    setFormQuickReplies(formQuickReplies.filter((_, i) => i !== index))
  }

  const resetFormAccountIds = () => {
    setFormLineAccountId("")
    setFormFacebookPageId("")
    setFormWhatsappAccountId("")
    setFormWahaAccountId("")
    setFormTelegramAccountId("")
    setFormInstagramAccountId("")
  }

  const getFormAccountId = () => {
    switch (formChannelType) {
      case "facebook":
        return formFacebookPageId
      case "whatsapp":
        return formWhatsappAccountId || formWahaAccountId
      case "telegram":
        return formTelegramAccountId
      case "instagram":
        return formInstagramAccountId
      default:
        return formLineAccountId
    }
  }

  // The WhatsApp selector combines official (Business API) and WAHA (QR-scan) accounts
  // into one dropdown; selecting an id resolves which underlying account type it belongs to.
  const handleWhatsappAccountChange = (id: string) => {
    if (whatsappAccounts.some((a) => a.id === id)) {
      setFormWhatsappAccountId(id)
      setFormWahaAccountId("")
    } else {
      setFormWahaAccountId(id)
      setFormWhatsappAccountId("")
    }
  }

  const handleSave = async () => {
    const accountId = getFormAccountId()
    if (!accountId || !formMessageText) {
      toast.error("กรุณากรอกข้อมูลให้ครบ")
      return
    }

    const payload = {
      channelType: formChannelType,
      lineAccountId: formChannelType === "line" ? formLineAccountId : "",
      facebookPageId: formChannelType === "facebook" ? formFacebookPageId : "",
      whatsappAccountId: formChannelType === "whatsapp" ? formWhatsappAccountId : "",
      wahaAccountId: formChannelType === "whatsapp" ? formWahaAccountId : "",
      telegramAccountId: formChannelType === "telegram" ? formTelegramAccountId : "",
      instagramAccountId: formChannelType === "instagram" ? formInstagramAccountId : "",
      messageText: formMessageText,
      imageUrl: formImageUrl,
      quickReplies: formQuickReplies,
      cooldownMinutes: formCooldownMinutes,
    }

    if (editingGreeting) {
      const res = await greetingMessageApi.update(editingGreeting.id, payload)
      if (res.error) {
        toast.error("แก้ไขไม่สำเร็จ")
        return
      }
      toast.success("แก้ไข Greeting Message สำเร็จ")
    } else {
      const res = await greetingMessageApi.create(payload)
      if (res.error) {
        toast.error("สร้างไม่สำเร็จ: " + res.error)
        return
      }
      toast.success("สร้าง Greeting Message สำเร็จ")
    }

    setIsDialogOpen(false)
    resetForm()
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบ Greeting Message นี้?")) return
    const res = await greetingMessageApi.delete(id)
    if (res.error) {
      toast.error("ลบไม่สำเร็จ")
      return
    }
    toast.success("ลบ Greeting Message สำเร็จ")
    fetchData()
  }

  const handleToggle = async (g: GreetingMessage) => {
    const res = await greetingMessageApi.update(g.id, { isActive: !g.isActive })
    if (res.error) {
      toast.error("เปลี่ยนสถานะไม่สำเร็จ")
      return
    }
    fetchData()
  }

  const getAccountLabel = (g: GreetingMessage) => {
    switch (g.channelType) {
      case "facebook":
        return g.facebookPageName || "Facebook Page"
      case "whatsapp":
        return g.whatsappAccountName || g.wahaAccountName || "WhatsApp"
      case "telegram":
        return g.telegramAccountName || "Telegram"
      case "instagram":
        return g.instagramAccountName || "Instagram"
      default:
        return g.lineAccountName || "LINE OA"
    }
  }

  const getAccountDetailLabel = (g: GreetingMessage) => {
    switch (g.channelType) {
      case "facebook":
        return `Facebook Page: ${g.facebookPageName || g.facebookPageId}`
      case "whatsapp":
        return `WhatsApp: ${g.whatsappAccountName || g.whatsappAccountId || g.wahaAccountName || g.wahaAccountId}`
      case "telegram":
        return `Telegram: ${g.telegramAccountName || g.telegramAccountId}`
      case "instagram":
        return `Instagram: ${g.instagramAccountName || g.instagramAccountId}`
      default:
        return `LINE OA: ${g.lineAccountName || g.lineAccountId}`
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Greeting Message</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold">Greeting Message</h1>
            <p className="text-muted-foreground text-sm">ตั้งค่าข้อความต้อนรับอัตโนมัติเมื่อลูกค้าทักมาครั้งแรกทาง LINE, Facebook, Instagram, WhatsApp หรือ Telegram</p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            สร้าง Greeting
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : greetings.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            ยังไม่มี Greeting Message — กดปุ่ม &quot;สร้าง Greeting&quot; เพื่อเริ่มต้น
          </div>
        ) : (
          <div className="grid gap-4">
            {greetings.map((g) => {
              const channelType = (g.channelType || "line") as GreetingChannelType
              return (
                <Card key={g.id}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        {getAccountLabel(g)}
                        <Badge variant="outline" className={`text-xs ${CHANNEL_BADGE_CLASSES[channelType]}`}>
                          {CHANNEL_LABELS[channelType]}
                        </Badge>
                        <Badge variant={g.isActive ? "default" : "secondary"}>
                          {g.isActive ? "เปิด" : "ปิด"}
                        </Badge>
                      </CardTitle>
                      <p className="text-xs text-muted-foreground mt-1">
                        {getAccountDetailLabel(g)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={g.isActive} onCheckedChange={() => handleToggle(g)} />
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEditDialog(g)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Clone"
                        onClick={() => {
                          setCloneSourceId(g.id)
                          setCloneChannelType(channelType)
                          setCloneTargetLineAccountId("")
                          setCloneTargetFacebookPageId("")
                          setCloneTargetWhatsappAccountId("")
                          setCloneTargetWahaAccountId("")
                          setCloneTargetTelegramAccountId("")
                          setCloneTargetInstagramAccountId("")
                          setIsCloneDialogOpen(true)
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(g.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-start gap-2">
                        <MessageSquare className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                        <p className="text-muted-foreground whitespace-pre-wrap">{g.messageText}</p>
                      </div>
                      {g.imageUrl && g.imageUrl !== "-" && g.imageUrl !== "" && (
                        <div className="text-xs text-muted-foreground">
                          📷 มีรูปภาพแนบ
                        </div>
                      )}
                      {g.quickReplies && g.quickReplies.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          <Zap className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          {g.quickReplies.map((qr, i) => (
                            <Badge key={i} variant="outline" className="text-xs">{qr}</Badge>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="pt-2">
                      <Link href={`/greeting-message/${g.id}/flow`}>
                        <Button variant="outline" size="sm" className="gap-1.5">
                          <GitBranch className="h-3.5 w-3.5" />
                          แก้ไข Flow
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingGreeting ? "แก้ไข Greeting Message" : "สร้าง Greeting Message"}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>ช่องทาง (Channel)</Label>
                <Select
                  value={formChannelType}
                  onValueChange={(v) => {
                    setFormChannelType(v as GreetingChannelType)
                    resetFormAccountIds()
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกช่องทาง" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="line">LINE OA</SelectItem>
                    <SelectItem value="facebook">Facebook Page</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formChannelType === "line" && (
                <div className="space-y-2">
                  <Label>LINE OA</Label>
                  <Select value={formLineAccountId} onValueChange={setFormLineAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก LINE OA" />
                    </SelectTrigger>
                    <SelectContent>
                      {lineAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {formChannelType === "facebook" && (
                <div className="space-y-2">
                  <Label>Facebook Page</Label>
                  <Select value={formFacebookPageId} onValueChange={setFormFacebookPageId}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก Facebook Page" />
                    </SelectTrigger>
                    <SelectContent>
                      {facebookPages.map((page) => (
                        <SelectItem key={page.id} value={page.id}>
                          {page.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {formChannelType === "whatsapp" && (
                <div className="space-y-2">
                  <Label>WhatsApp Account</Label>
                  <Select value={formWhatsappAccountId || formWahaAccountId} onValueChange={handleWhatsappAccountChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก WhatsApp Account" />
                    </SelectTrigger>
                    <SelectContent>
                      {whatsappAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name}
                        </SelectItem>
                      ))}
                      {wahaAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name} (QR)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {whatsappAccounts.length === 0 && wahaAccounts.length === 0 && (
                    <p className="text-xs text-muted-foreground">ยังไม่มี WhatsApp Account ที่เชื่อมต่อ — ไปที่หน้า Channels &gt; WhatsApp เพื่อเชื่อมต่อก่อน</p>
                  )}
                </div>
              )}

              {formChannelType === "instagram" && (
                <div className="space-y-2">
                  <Label>Instagram Account</Label>
                  <Select value={formInstagramAccountId} onValueChange={setFormInstagramAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก Instagram Account" />
                    </SelectTrigger>
                    <SelectContent>
                      {instagramAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name || acc.username}{acc.username ? ` (@${acc.username})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {instagramAccounts.length === 0 && (
                    <p className="text-xs text-muted-foreground">ยังไม่มี Instagram Account ที่เชื่อมต่อ — ไปที่หน้า Channels &gt; Instagram เพื่อเชื่อมต่อก่อน</p>
                  )}
                </div>
              )}

              {formChannelType === "telegram" && (
                <div className="space-y-2">
                  <Label>Telegram Account</Label>
                  <Select value={formTelegramAccountId} onValueChange={setFormTelegramAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder="เลือก Telegram Account" />
                    </SelectTrigger>
                    <SelectContent>
                      {telegramAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          {acc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label>ข้อความต้อนรับ</Label>
                <Textarea
                  value={formMessageText}
                  onChange={(e) => setFormMessageText(e.target.value)}
                  placeholder="สวัสดีค่ะคุณพี่ {{name}} 🙏 น้องโยชิยินดีให้บริการค่ะ"
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">ใช้ <code className="bg-muted px-1 rounded">{"{{name}}"}</code> เพื่อแทนชื่อของลูกค้า</p>
              </div>

              <div className="space-y-2">
                <Label>ระยะเวลา Cooldown (เริ่ม Flow ใหม่เมื่อลูกค้าไม่ทักเกิน...)</Label>
                <div className="flex items-center gap-2">
                  <Input type="number" min={0} value={formCooldownMinutes} onChange={(e) => setFormCooldownMinutes(Number(e.target.value))} className="w-24" />
                  <span className="text-sm text-muted-foreground">นาที</span>
                  <span className="text-xs text-muted-foreground">(0 = ส่งเฉพาะลูกค้าใหม่)</span>
                </div>
                <p className="text-xs text-muted-foreground">ถ้าลูกค้าทักมาล่าสุดหรือตอบมาล่าสุดเกินเวลาที่กำหนด จะเริ่ม Flow ข้อความต้อนรับใหม่</p>
              </div>

              <div className="space-y-2">
                <Label>URL รูปภาพ (ถ้ามี)</Label>
                <Input value={formImageUrl} onChange={(e) => setFormImageUrl(e.target.value)} placeholder="https://..." />
              </div>

              <div className="space-y-2">
                <Label>Quick Reply (ปุ่มตอบเร็ว)</Label>
                <p className="text-xs text-muted-foreground">
                  ปุ่มจะแสดงใต้ข้อความใน {CHANNEL_LABELS[formChannelType]} ให้ลูกค้ากดตอบได้ทันที (สูงสุด 13 ปุ่ม, ไม่เกิน 20 ตัวอักษร/ปุ่ม)
                  {(formChannelType === "whatsapp" || formChannelType === "telegram") && " — สำหรับ WhatsApp และ Telegram จะแนบเป็นข้อความแทนปุ่ม"}
                </p>
                <div className="flex gap-2">
                  <Input
                    value={newQuickReply}
                    onChange={(e) => setNewQuickReply(e.target.value)}
                    placeholder="เช่น สนใจสินค้า"
                    maxLength={20}
                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addQuickReply() } }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={addQuickReply} className="shrink-0">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {formQuickReplies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {formQuickReplies.map((qr, i) => (
                      <Badge key={i} variant="secondary" className="flex items-center gap-1 pr-1">
                        {qr}
                        <button type="button" onClick={() => removeQuickReply(i)} className="ml-0.5 hover:text-destructive">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">ยกเลิก</Button>
              </DialogClose>
              <Button onClick={handleSave}>บันทึก</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Clone Dialog */}
        <Dialog open={isCloneDialogOpen} onOpenChange={setIsCloneDialogOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Clone Greeting Message</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">เลือกช่องทางและปลายทางที่จะ clone ไป (รวม Flow ทั้งหมด)</p>
              <div className="space-y-2">
                <Label>ช่องทางปลายทาง</Label>
                <Select
                  value={cloneChannelType}
                  onValueChange={(v) => {
                    setCloneChannelType(v as GreetingChannelType)
                    setCloneTargetLineAccountId("")
                    setCloneTargetFacebookPageId("")
                    setCloneTargetWhatsappAccountId("")
                    setCloneTargetWahaAccountId("")
                    setCloneTargetTelegramAccountId("")
                    setCloneTargetInstagramAccountId("")
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="เลือกช่องทาง..." /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="line">LINE OA</SelectItem>
                    <SelectItem value="facebook">Facebook Page</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {cloneChannelType === "line" && (
                <div className="space-y-2">
                  <Label>LINE OA ปลายทาง</Label>
                  <Select value={cloneTargetLineAccountId} onValueChange={setCloneTargetLineAccountId}>
                    <SelectTrigger><SelectValue placeholder="เลือก LINE OA..." /></SelectTrigger>
                    <SelectContent>
                      {lineAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name || acc.id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {cloneChannelType === "facebook" && (
                <div className="space-y-2">
                  <Label>Facebook Page ปลายทาง</Label>
                  <Select value={cloneTargetFacebookPageId} onValueChange={setCloneTargetFacebookPageId}>
                    <SelectTrigger><SelectValue placeholder="เลือก Facebook Page..." /></SelectTrigger>
                    <SelectContent>
                      {facebookPages.map((page) => (
                        <SelectItem key={page.id} value={page.id}>{page.name || page.id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {cloneChannelType === "whatsapp" && (
                <div className="space-y-2">
                  <Label>WhatsApp Account ปลายทาง</Label>
                  <Select
                    value={cloneTargetWhatsappAccountId || cloneTargetWahaAccountId}
                    onValueChange={(id) => {
                      if (whatsappAccounts.some((a) => a.id === id)) {
                        setCloneTargetWhatsappAccountId(id)
                        setCloneTargetWahaAccountId("")
                      } else {
                        setCloneTargetWahaAccountId(id)
                        setCloneTargetWhatsappAccountId("")
                      }
                    }}
                  >
                    <SelectTrigger><SelectValue placeholder="เลือก WhatsApp Account..." /></SelectTrigger>
                    <SelectContent>
                      {whatsappAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name || acc.id}</SelectItem>
                      ))}
                      {wahaAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name || acc.id} (QR)</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {cloneChannelType === "instagram" && (
                <div className="space-y-2">
                  <Label>Instagram Account ปลายทาง</Label>
                  <Select value={cloneTargetInstagramAccountId} onValueChange={setCloneTargetInstagramAccountId}>
                    <SelectTrigger><SelectValue placeholder="เลือก Instagram Account..." /></SelectTrigger>
                    <SelectContent>
                      {instagramAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name || acc.username || acc.id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {cloneChannelType === "telegram" && (
                <div className="space-y-2">
                  <Label>Telegram Account ปลายทาง</Label>
                  <Select value={cloneTargetTelegramAccountId} onValueChange={setCloneTargetTelegramAccountId}>
                    <SelectTrigger><SelectValue placeholder="เลือก Telegram Account..." /></SelectTrigger>
                    <SelectContent>
                      {telegramAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>{acc.name || acc.id}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">ยกเลิก</Button>
              </DialogClose>
              <Button onClick={async () => {
                const targetId = {
                  line: cloneTargetLineAccountId,
                  facebook: cloneTargetFacebookPageId,
                  whatsapp: cloneTargetWhatsappAccountId || cloneTargetWahaAccountId,
                  telegram: cloneTargetTelegramAccountId,
                  instagram: cloneTargetInstagramAccountId,
                }[cloneChannelType]
                if (!targetId) {
                  toast.error("กรุณาเลือกปลายทาง")
                  return
                }
                const cloneData: Record<string, string> = { channelType: cloneChannelType }
                if (cloneChannelType === "facebook") {
                  cloneData.facebookPageId = cloneTargetFacebookPageId
                } else if (cloneChannelType === "whatsapp") {
                  cloneData.whatsappAccountId = cloneTargetWhatsappAccountId
                  cloneData.wahaAccountId = cloneTargetWahaAccountId
                } else if (cloneChannelType === "telegram") {
                  cloneData.telegramAccountId = cloneTargetTelegramAccountId
                } else if (cloneChannelType === "instagram") {
                  cloneData.instagramAccountId = cloneTargetInstagramAccountId
                } else {
                  cloneData.lineAccountId = cloneTargetLineAccountId
                }
                const res = await greetingMessageApi.clone(cloneSourceId, cloneData)
                if (res.error) {
                  toast.error("Clone ไม่สำเร็จ: " + res.error)
                  return
                }
                toast.success("Clone สำเร็จ!")
                setIsCloneDialogOpen(false)
                fetchData()
              }}>
                <Copy className="h-4 w-4 mr-1" /> Clone
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
