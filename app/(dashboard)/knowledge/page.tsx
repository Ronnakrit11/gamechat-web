"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Search, Bot, ImageIcon, Loader2, X } from "lucide-react"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Card, CardContent } from "@/components/ui/card"
import { toast } from "sonner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  knowledgeApi,
  inboxApi,
  lineAccountApi,
  facebookPageApi,
  whatsappAccountApi,
  wahaApi,
  telegramAccountApi,
  type KnowledgeItem,
  type LineAccount,
  type FacebookPage,
  type WhatsAppAccount,
  type WAHAAccount,
  type TelegramAccount,
} from "@/lib/api"

export default function KnowledgePage() {
  const [items, setItems] = React.useState<KnowledgeItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<KnowledgeItem | null>(null)
  const [deleteItem, setDeleteItem] = React.useState<KnowledgeItem | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  // Channel accounts
  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [facebookPages, setFacebookPages] = React.useState<FacebookPage[]>([])
  const [whatsappAccounts, setWhatsappAccounts] = React.useState<WhatsAppAccount[]>([])
  const [wahaAccounts, setWahaAccounts] = React.useState<WAHAAccount[]>([])
  const [telegramAccounts, setTelegramAccounts] = React.useState<TelegramAccount[]>([])

  // Form state
  const [title, setTitle] = React.useState("")
  const [keywordsInput, setKeywordsInput] = React.useState("")
  const [answerText, setAnswerText] = React.useState("")
  const [answerImageUrl, setAnswerImageUrl] = React.useState("")
  const [isActive, setIsActive] = React.useState(true)
  const [channelType, setChannelType] = React.useState("")
  const [channelId, setChannelId] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const fetchItems = React.useCallback(async () => {
    setIsLoading(true)
    const response = await knowledgeApi.list()
    if (response.data) {
      setItems(response.data)
    }
    setIsLoading(false)
  }, [])

  const fetchChannels = React.useCallback(async () => {
    const [lineRes, fbRes, waRes, wahaRes, tgRes] = await Promise.all([
      lineAccountApi.list(),
      facebookPageApi.list(),
      whatsappAccountApi.list(),
      wahaApi.list(),
      telegramAccountApi.list(),
    ])
    if (lineRes.data) setLineAccounts(lineRes.data)
    if (fbRes.data) setFacebookPages(fbRes.data)
    if (waRes.data) setWhatsappAccounts(waRes.data)
    if (wahaRes.data) setWahaAccounts(wahaRes.data)
    if (tgRes.data) setTelegramAccounts(tgRes.data)
  }, [])

  React.useEffect(() => {
    fetchItems()
    fetchChannels()
  }, [fetchItems, fetchChannels])

  const resetForm = () => {
    setTitle("")
    setKeywordsInput("")
    setAnswerText("")
    setAnswerImageUrl("")
    setIsActive(true)
    setChannelType("")
    setChannelId("")
    setEditingItem(null)
  }

  const openCreateDialog = () => {
    resetForm()
    setIsDialogOpen(true)
  }

  const openEditDialog = (item: KnowledgeItem) => {
    setEditingItem(item)
    setTitle(item.title)
    setKeywordsInput(item.keywords.join(", "))
    setAnswerText(item.answerText)
    setAnswerImageUrl(item.answerImageUrl || "")
    setIsActive(item.isActive)
    setChannelType(item.channelType || "")
    setChannelId(item.channelId || "")
    setIsDialogOpen(true)
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

    setIsUploading(true)
    const uploadResponse = await inboxApi.uploadImage(file)
    if (uploadResponse.error) {
      toast.error("อัพโหลดรูปภาพไม่สำเร็จ: " + uploadResponse.error)
    } else if (uploadResponse.data?.url) {
      setAnswerImageUrl(uploadResponse.data.url)
      toast.success("อัพโหลดรูปภาพสำเร็จ")
    }
    setIsUploading(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("กรุณาใส่ชื่อหัวข้อ")
      return
    }

    const keywords = keywordsInput
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k.length > 0)

    if (keywords.length === 0) {
      toast.error("กรุณาใส่ keyword อย่างน้อย 1 คำ")
      return
    }

    if (!answerText.trim() && !answerImageUrl) {
      toast.error("กรุณาใส่คำตอบ (ข้อความ หรือ รูปภาพ)")
      return
    }

    setIsSaving(true)

    const data = {
      title: title.trim(),
      keywords,
      answerText: answerText.trim(),
      answerImageUrl: answerImageUrl || undefined,
      isActive,
      channelId: channelId || "",
      channelType: channelType || "",
    }

    if (editingItem) {
      const response = await knowledgeApi.update(editingItem.id, data)
      if (response.error) {
        toast.error("แก้ไขไม่สำเร็จ: " + response.error)
      } else {
        toast.success("แก้ไขสำเร็จ")
        setIsDialogOpen(false)
        fetchItems()
      }
    } else {
      const response = await knowledgeApi.create(data)
      if (response.error) {
        toast.error("เพิ่มไม่สำเร็จ: " + response.error)
      } else {
        toast.success("เพิ่มความรู้สำเร็จ")
        setIsDialogOpen(false)
        fetchItems()
      }
    }

    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deleteItem) return

    const response = await knowledgeApi.delete(deleteItem.id)
    if (response.error) {
      toast.error("ลบไม่สำเร็จ: " + response.error)
    } else {
      toast.success("ลบสำเร็จ")
      fetchItems()
    }
    setDeleteItem(null)
  }

  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.keywords.some((k) => k.toLowerCase().includes(searchQuery.toLowerCase())) ||
      item.answerText.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>ความรู้บอท</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Bot className="h-6 w-6" />
              ความรู้บอท
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              จัดการข้อมูลความรู้ผลิตภัณฑ์สำหรับบอทตอบอัตโนมัติ
            </p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            เพิ่มความรู้
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาหัวข้อ, keyword, คำตอบ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Items list */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            {items.length === 0 ? (
              <div>
                <Bot className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">ยังไม่มีข้อมูลความรู้</p>
                <p className="text-sm mt-1">กดปุ่ม &quot;เพิ่มความรู้&quot; เพื่อเริ่มต้น</p>
              </div>
            ) : (
              <p>ไม่พบผลลัพธ์สำหรับ &quot;{searchQuery}&quot;</p>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredItems.map((item) => (
              <Card key={item.id} className={!item.isActive ? "opacity-60" : ""}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-base">{item.title}</h3>
                        {item.channelType === "line" && (
                          <Badge variant="outline" className="text-xs bg-green-500/10 text-green-700 border-green-200">
                            LINE: {lineAccounts.find(a => a.id === item.channelId)?.name || item.channelId}
                          </Badge>
                        )}
                        {item.channelType === "facebook" && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-700 border-blue-200">
                            FB: {facebookPages.find(p => p.id === item.channelId)?.name || item.channelId}
                          </Badge>
                        )}
                        {item.channelType === "whatsapp" && (
                          <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-700 border-emerald-200">
                            WhatsApp: {whatsappAccounts.find(a => a.id === item.channelId)?.name || wahaAccounts.find(a => a.id === item.channelId)?.name || item.channelId}
                          </Badge>
                        )}
                        {item.channelType === "telegram" && (
                          <Badge variant="outline" className="text-xs bg-sky-500/10 text-sky-700 border-sky-200">
                            Telegram: {telegramAccounts.find(a => a.id === item.channelId)?.name || item.channelId}
                          </Badge>
                        )}
                        {!item.channelType && (
                          <Badge variant="outline" className="text-xs">ทุกแอคเคาท์</Badge>
                        )}
                        {!item.isActive && (
                          <Badge variant="secondary" className="text-xs">ปิดใช้งาน</Badge>
                        )}
                      </div>

                      {/* Keywords */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {item.keywords.map((keyword, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs font-normal">
                            {keyword}
                          </Badge>
                        ))}
                      </div>

                      {/* Answer preview */}
                      <div className="flex gap-3">
                        {item.answerImageUrl && (
                          <img
                            src={item.answerImageUrl}
                            alt="answer"
                            className="h-16 w-16 rounded-md object-cover border shrink-0"
                          />
                        )}
                        {item.answerText && (
                          <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                            {item.answerText}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditDialog(item)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteItem(item)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingItem ? "แก้ไขความรู้" : "เพิ่มความรู้ใหม่"}</DialogTitle>
            <DialogDescription>
              ใส่ข้อมูลความรู้ผลิตภัณฑ์ที่บอทจะใช้ตอบลูกค้า
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Title */}
            <div className="space-y-2">
              <Label>ชื่อหัวข้อ *</Label>
              <Input
                placeholder="เช่น ราคาสินค้า, วิธีสั่งซื้อ"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Channel Selector */}
            <div className="space-y-2">
              <Label>แอคเคาท์ที่ใช้</Label>
              <Select
                value={channelType && channelId ? `${channelType}:${channelId}` : "all"}
                onValueChange={(val) => {
                  if (val === "all") {
                    setChannelType("")
                    setChannelId("")
                  } else {
                    const [type, id] = val.split(":")
                    setChannelType(type)
                    setChannelId(id)
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="เลือกแอคเคาท์" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ทุกแอคเคาท์ (ใช้กับทุกช่องทาง)</SelectItem>
                  {lineAccounts.map((acc) => (
                    <SelectItem key={`line:${acc.id}`} value={`line:${acc.id}`}>
                      🟢 LINE: {acc.name}
                    </SelectItem>
                  ))}
                  {facebookPages.map((page) => (
                    <SelectItem key={`facebook:${page.id}`} value={`facebook:${page.id}`}>
                      🔵 Facebook: {page.name}
                    </SelectItem>
                  ))}
                  {whatsappAccounts.map((acc) => (
                    <SelectItem key={`whatsapp:${acc.id}`} value={`whatsapp:${acc.id}`}>
                      🟩 WhatsApp: {acc.name}
                    </SelectItem>
                  ))}
                  {wahaAccounts.map((acc) => (
                    <SelectItem key={`whatsapp:${acc.id}`} value={`whatsapp:${acc.id}`}>
                      🟩 WhatsApp (QR): {acc.name}
                    </SelectItem>
                  ))}
                  {telegramAccounts.map((acc) => (
                    <SelectItem key={`telegram:${acc.id}`} value={`telegram:${acc.id}`}>
                      🔷 Telegram: {acc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                เลือกแอคเคาท์ที่จะใช้ความรู้นี้ หรือเลือก &quot;ทุกแอคเคาท์&quot; เพื่อใช้กับทุกช่องทาง
              </p>
            </div>

            {/* Keywords */}
            <div className="space-y-2">
              <Label>Keywords (คั่นด้วยเครื่องหมายจุลภาค) *</Label>
              <Input
                placeholder="เช่น ราคา, ราคาเท่าไหร่, กี่บาท"
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                ใส่คำที่ลูกค้าอาจจะถาม คั่นด้วย , (comma) เช่น &quot;ราคา, ราคาเท่าไหร่, กี่บาท&quot;
              </p>
            </div>

            {/* Answer Text */}
            <div className="space-y-2">
              <Label>คำตอบ (ข้อความ)</Label>
              <Textarea
                placeholder="ข้อความที่บอทจะตอบลูกค้า..."
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                rows={4}
              />
            </div>

            {/* Answer Image */}
            <div className="space-y-2">
              <Label>รูปภาพคำตอบ (ไม่บังคับ)</Label>
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <ImageIcon className="h-4 w-4 mr-2" />
                  )}
                  อัพโหลดรูป
                </Button>
                {answerImageUrl && (
                  <div className="relative">
                    <img
                      src={answerImageUrl}
                      alt="preview"
                      className="h-12 w-12 rounded-md object-cover border"
                    />
                    <button
                      className="absolute -top-1.5 -right-1.5 bg-destructive text-destructive-foreground rounded-full h-4 w-4 flex items-center justify-center"
                      onClick={() => setAnswerImageUrl("")}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Active toggle */}
            <div className="flex items-center gap-3">
              <Switch
                checked={isActive}
                onCheckedChange={setIsActive}
                id="is-active"
              />
              <Label htmlFor="is-active">เปิดใช้งาน</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              {editingItem ? "บันทึก" : "เพิ่ม"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการลบ</AlertDialogTitle>
            <AlertDialogDescription>
              คุณต้องการลบ &quot;{deleteItem?.title}&quot; หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              ลบ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
