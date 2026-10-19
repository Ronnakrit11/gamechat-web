"use client"

import * as React from "react"
import { Save, Loader2, User, Phone, Mail, MapPin, FileText, ChevronDown, ChevronUp, HandCoins } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RecordPaymentDialog } from "@/components/record-payment-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { inboxApi, type CustomerInfo } from "@/lib/api"
import { type Conversation } from "@/store/inbox.store"
import { toast } from "sonner"

interface CustomerInfoPanelProps {
  conversation: Conversation
}

export function CustomerInfoPanel({ conversation }: CustomerInfoPanelProps) {
  const [info, setInfo] = React.useState<CustomerInfo>({
    conversationId: conversation.id,
    phone: "",
    email: "",
    address: "",
    notes: "",
    customField1: "",
    customField2: "",
    customField3: "",
    updatedAt: "",
  })
  const [showPay, setShowPay] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [showBasicInfo, setShowBasicInfo] = React.useState(true)
  const [showNotes, setShowNotes] = React.useState(true)
  const [showCustomFields, setShowCustomFields] = React.useState(false)

  React.useEffect(() => {
    const fetchInfo = async () => {
      setIsLoading(true)
      const res = await inboxApi.getCustomerInfo(conversation.id)
      if (res.data) {
        setInfo(res.data)
      }
      setIsLoading(false)
    }
    fetchInfo()
  }, [conversation.id])

  const handleSave = async () => {
    setIsSaving(true)
    const res = await inboxApi.saveCustomerInfo(conversation.id, info)
    if (res.error) {
      toast.error("บันทึกไม่สำเร็จ")
    } else {
      toast.success("บันทึกข้อมูลลูกค้าแล้ว")
    }
    setIsSaving(false)
  }

  const getInitials = (name: string | undefined) => {
    if (!name) return "?"
    return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col border-l bg-background">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="font-semibold text-sm">ข้อมูลลูกค้า</h3>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowPay(true)}>
          <HandCoins className="h-3.5 w-3.5 mr-1" />บันทึกรับเงิน
        </Button>
      </div>
      <RecordPaymentDialog
        open={showPay}
        onOpenChange={setShowPay}
        defaults={{ customerName: conversation.customerName, channel: conversation.platform, notes: "จากแชต" }}
      />

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Customer Profile */}
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage src={conversation.customerAvatar} />
              <AvatarFallback>{getInitials(conversation.customerName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm truncate">{conversation.customerName}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <Badge variant="outline" className="text-[10px] h-4">
                  {conversation.platform}
                </Badge>
                {conversation.lineAccountName && (
                  <Badge variant="secondary" className="text-[10px] h-4">
                    {conversation.lineAccountName}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Basic Info Section */}
          <div className="rounded-lg border">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowBasicInfo(!showBasicInfo)}
            >
              <span className="flex items-center gap-2">
                <User className="h-3.5 w-3.5" />
                ข้อมูลพื้นฐาน
              </span>
              {showBasicInfo ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showBasicInfo && (
              <div className="border-t px-3 py-3 space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1">
                    <Phone className="h-3 w-3" /> เบอร์โทร
                  </Label>
                  <Input
                    placeholder="08x-xxx-xxxx"
                    value={info.phone}
                    onChange={(e) => setInfo({ ...info, phone: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1">
                    <Mail className="h-3 w-3" /> อีเมล
                  </Label>
                  <Input
                    placeholder="email@example.com"
                    value={info.email}
                    onChange={(e) => setInfo({ ...info, email: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> ที่อยู่
                  </Label>
                  <Textarea
                    placeholder="ที่อยู่ลูกค้า"
                    value={info.address}
                    onChange={(e) => setInfo({ ...info, address: e.target.value })}
                    className="text-sm min-h-[60px] resize-none"
                    rows={2}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Notes Section */}
          <div className="rounded-lg border">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowNotes(!showNotes)}
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5" />
                หมายเหตุ
              </span>
              {showNotes ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showNotes && (
              <div className="border-t px-3 py-3">
                <Textarea
                  placeholder="บันทึกหมายเหตุเกี่ยวกับลูกค้า..."
                  value={info.notes}
                  onChange={(e) => setInfo({ ...info, notes: e.target.value })}
                  className="text-sm min-h-[100px] resize-none"
                  rows={4}
                />
              </div>
            )}
          </div>

          {/* Custom Fields Section */}
          <div className="rounded-lg border">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowCustomFields(!showCustomFields)}
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5" />
                ข้อมูลเพิ่มเติม
              </span>
              {showCustomFields ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showCustomFields && (
              <div className="border-t px-3 py-3 space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs">ฟิลด์ 1</Label>
                  <Input
                    placeholder="ข้อมูลเพิ่มเติม"
                    value={info.customField1}
                    onChange={(e) => setInfo({ ...info, customField1: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">ฟิลด์ 2</Label>
                  <Input
                    placeholder="ข้อมูลเพิ่มเติม"
                    value={info.customField2}
                    onChange={(e) => setInfo({ ...info, customField2: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">ฟิลด์ 3</Label>
                  <Input
                    placeholder="ข้อมูลเพิ่มเติม"
                    value={info.customField3}
                    onChange={(e) => setInfo({ ...info, customField3: e.target.value })}
                    className="h-8 text-sm"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full"
            size="sm"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            บันทึก
          </Button>
        </div>
      </ScrollArea>
    </div>
  )
}
