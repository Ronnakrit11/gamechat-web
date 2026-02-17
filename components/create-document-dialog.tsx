"use client"

import * as React from "react"
import { Plus, Trash2, FileText, Send, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import {
  documentApi,
  productApi,
  companyInfoApi,
  inboxApi,
  type DocumentItem,
  type Product,
  type Document as DocType,
} from "@/lib/api"
import { generatePDFBlob, loadImageAsBase64 } from "@/lib/pdf-generator"

interface CreateDocumentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  customerName?: string
  customerPhone?: string
  customerEmail?: string
  customerAddress?: string
  conversationId?: string
  platform?: string
  onCreated?: () => void
  onMessageSent?: (content: string) => void
}

export function CreateDocumentDialog({
  open,
  onOpenChange,
  customerName = "",
  customerPhone = "",
  customerEmail = "",
  customerAddress = "",
  conversationId,
  platform,
  onCreated,
  onMessageSent,
}: CreateDocumentDialogProps) {
  const [products, setProducts] = React.useState<Product[]>([])
  const [isSaving, setIsSaving] = React.useState(false)
  const [isSendingToChat, setIsSendingToChat] = React.useState(false)

  const [formData, setFormData] = React.useState<{
    documentType: "quotation" | "invoice" | "receipt"
    customerName: string
    customerAddress: string
    customerPhone: string
    customerEmail: string
    items: DocumentItem[]
    notes: string
  }>({
    documentType: "quotation",
    customerName: "",
    customerAddress: "",
    customerPhone: "",
    customerEmail: "",
    items: [],
    notes: "",
  })

  React.useEffect(() => {
    if (open) {
      setFormData({
        documentType: "quotation",
        customerName: customerName,
        customerAddress: customerAddress,
        customerPhone: customerPhone,
        customerEmail: customerEmail,
        items: [],
        notes: "",
      })
      fetchProducts()
    }
  }, [open, customerName, customerPhone, customerEmail, customerAddress])

  const fetchProducts = async () => {
    const response = await productApi.list()
    if (response.data) {
      setProducts(response.data.filter((p) => p.isActive))
    }
  }

  const subtotal = React.useMemo(() => {
    return formData.items.reduce((sum, item) => sum + item.total, 0)
  }, [formData.items])

  const vatAmount = React.useMemo(() => {
    return subtotal * 0.07
  }, [subtotal])

  const total = React.useMemo(() => {
    return subtotal + vatAmount
  }, [subtotal, vatAmount])

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        { productId: "", name: "", description: "", quantity: 1, unitPrice: 0, total: 0 },
      ],
    })
  }

  const updateItem = (index: number, field: keyof DocumentItem, value: string | number) => {
    const newItems = [...formData.items]
    const item = { ...newItems[index] }

    if (field === "productId") {
      const product = products.find((p) => p.id === value)
      if (product) {
        item.productId = product.id
        item.name = product.name
        item.description = product.description || ""
        item.unitPrice = product.price
        item.total = item.quantity * product.price
      }
    } else if (field === "quantity") {
      item.quantity = Number(value) || 0
      item.total = item.quantity * item.unitPrice
    } else if (field === "unitPrice") {
      item.unitPrice = Number(value) || 0
      item.total = item.quantity * item.unitPrice
    } else if (field === "name") {
      item.name = String(value)
    } else if (field === "description") {
      item.description = String(value)
    }

    newItems[index] = item
    setFormData({ ...formData, items: newItems })
  }

  const removeItem = (index: number) => {
    const newItems = formData.items.filter((_, i) => i !== index)
    setFormData({ ...formData, items: newItems })
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price)
  }

  const createDocument = async () => {
    if (!formData.customerName) {
      toast.error("กรุณากรอกชื่อลูกค้า")
      return null
    }
    if (formData.items.length === 0) {
      toast.error("กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการ")
      return null
    }

    const response = await documentApi.create({
      documentType: formData.documentType,
      customerName: formData.customerName,
      customerAddress: formData.customerAddress,
      customerPhone: formData.customerPhone,
      customerEmail: formData.customerEmail,
      items: formData.items,
      subtotal: subtotal,
      vatRate: 7,
      vatAmount: vatAmount,
      total: total,
      notes: formData.notes,
    })

    if (response.error) {
      toast.error("สร้างเอกสารไม่สำเร็จ: " + response.error)
      return null
    }

    return response.data as DocType
  }

  const handleSave = async () => {
    setIsSaving(true)
    const doc = await createDocument()
    if (doc) {
      toast.success("สร้างเอกสารสำเร็จ: " + doc.documentNumber)
      onOpenChange(false)
      onCreated?.()
    }
    setIsSaving(false)
  }

  const handleSaveAndSend = async () => {
    if (!conversationId || !platform) {
      toast.error("ไม่สามารถส่งในแชทได้ (ไม่พบ conversation)")
      return
    }

    setIsSendingToChat(true)
    const toastId = toast.loading("กำลังสร้างเอกสารและส่ง PDF...")

    try {
      // 1. Create document
      const doc = await createDocument()
      if (!doc) {
        toast.dismiss(toastId)
        setIsSendingToChat(false)
        return
      }

      // 2. Fetch company info and logo for PDF
      const companyRes = await companyInfoApi.get()
      const companyInfo = companyRes.data || null
      let logoBase64: string | null = null
      if (companyInfo?.logoUrl) {
        logoBase64 = await loadImageAsBase64(companyInfo.logoUrl)
      }

      // 3. Generate PDF blob
      const pdfBlob = await generatePDFBlob(doc, companyInfo, logoBase64)

      // 4. Upload PDF to server
      const pdfFile = new File([pdfBlob], `${doc.documentNumber}.pdf`, { type: "application/pdf" })
      const uploadFormData = new FormData()
      uploadFormData.append("file", pdfFile)

      const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"
      const uploadRes = await fetch(`${API_URL}/api/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: uploadFormData,
      })

      if (!uploadRes.ok) {
        throw new Error("อัพโหลด PDF ไม่สำเร็จ")
      }

      const uploadData = await uploadRes.json()
      const pdfUrl = uploadData.url

      // 5. Send PDF URL as message in chat
      const docTypeLabels: Record<string, string> = {
        quotation: "ใบเสนอราคา",
        invoice: "ใบเรียกเก็บเงิน",
        receipt: "ใบเสร็จรับเงิน",
      }
      const label = docTypeLabels[doc.documentType] || doc.documentType
      const msgContent = `📄 ${label} ${doc.documentNumber}\nยอดรวม: ${formatPrice(doc.total)} บาท\n\n${pdfUrl}`

      // Optimistic update - show message in chat immediately
      onMessageSent?.(msgContent)

      const sendRes = await inboxApi.sendMessage(conversationId, msgContent, platform)
      if (sendRes.error) {
        throw new Error("ส่งข้อความไม่สำเร็จ: " + sendRes.error)
      }

      toast.success("สร้างเอกสารและส่งให้ลูกค้าในแชทเรียบร้อย", { id: toastId })
      onOpenChange(false)
      onCreated?.()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาด"
      toast.error(message, { id: toastId })
    }

    setIsSendingToChat(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>สร้างเอกสารใหม่</DialogTitle>
          <DialogDescription>
            เลือกประเภทเอกสาร กรอกข้อมูลลูกค้า และเพิ่มรายการสินค้า
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Document Type */}
          <div className="space-y-2">
            <Label>ประเภทเอกสาร</Label>
            <Select
              value={formData.documentType}
              onValueChange={(v) => setFormData({ ...formData, documentType: v as "quotation" | "invoice" | "receipt" })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quotation">ใบเสนอราคา</SelectItem>
                <SelectItem value="invoice">ใบเรียกเก็บเงิน</SelectItem>
                <SelectItem value="receipt">ใบเสร็จรับเงิน</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Customer Info */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">ข้อมูลลูกค้า</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">ชื่อลูกค้า *</Label>
                <Input
                  placeholder="ชื่อลูกค้า/บริษัท"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">เบอร์โทร</Label>
                <Input
                  placeholder="08x-xxx-xxxx"
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">อีเมล</Label>
                <Input
                  placeholder="email@example.com"
                  value={formData.customerEmail}
                  onChange={(e) => setFormData({ ...formData, customerEmail: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">ที่อยู่</Label>
                <Input
                  placeholder="ที่อยู่ลูกค้า"
                  value={formData.customerAddress}
                  onChange={(e) => setFormData({ ...formData, customerAddress: e.target.value })}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">รายการสินค้า/บริการ</Label>
              <Button variant="outline" size="sm" onClick={addItem}>
                <Plus className="h-3 w-3 mr-1" />
                เพิ่มรายการ
              </Button>
            </div>

            {formData.items.length === 0 ? (
              <div className="text-center py-6 text-muted-foreground border rounded-lg border-dashed">
                <FileText className="h-6 w-6 mx-auto mb-2 opacity-50" />
                <p className="text-sm">ยังไม่มีรายการ กดปุ่ม &quot;เพิ่มรายการ&quot;</p>
              </div>
            ) : (
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div key={index} className="border rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">รายการ #{index + 1}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(index)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="col-span-2 space-y-1">
                        <Label className="text-xs">เลือกสินค้า</Label>
                        <Select
                          value={item.productId || "custom"}
                          onValueChange={(v) => {
                            if (v === "custom") {
                              const newItems = [...formData.items]
                              newItems[index] = { ...newItems[index], productId: "", name: "", description: "", unitPrice: 0, total: 0 }
                              setFormData({ ...formData, items: newItems })
                            } else {
                              updateItem(index, "productId", v)
                            }
                          }}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="เลือกสินค้า..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="custom">-- กรอกเอง --</SelectItem>
                            {products.map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                {p.name} - {formatPrice(p.price)} ฿
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      {!item.productId && (
                        <>
                          <div className="space-y-1">
                            <Label className="text-xs">ชื่อรายการ</Label>
                            <Input
                              className="h-8 text-sm"
                              placeholder="ชื่อสินค้า/บริการ"
                              value={item.name}
                              onChange={(e) => updateItem(index, "name", e.target.value)}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">รายละเอียด</Label>
                            <Input
                              className="h-8 text-sm"
                              placeholder="รายละเอียด"
                              value={item.description}
                              onChange={(e) => updateItem(index, "description", e.target.value)}
                            />
                          </div>
                        </>
                      )}
                      <div className="space-y-1">
                        <Label className="text-xs">จำนวน</Label>
                        <Input
                          className="h-8 text-sm"
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItem(index, "quantity", e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">ราคาต่อหน่วย</Label>
                        <Input
                          className="h-8 text-sm"
                          type="number"
                          min="0"
                          step="0.01"
                          value={item.unitPrice}
                          onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="text-right text-sm font-medium">
                      รวม: {formatPrice(item.total)} ฿
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Totals */}
            {formData.items.length > 0 && (
              <div className="border rounded-lg p-3 space-y-1 bg-muted/30">
                <div className="flex justify-between text-sm">
                  <span>ยอดรวมก่อน VAT</span>
                  <span>{formatPrice(subtotal)} ฿</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>VAT 7%</span>
                  <span>{formatPrice(vatAmount)} ฿</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>ยอดรวมทั้งสิ้น</span>
                  <span>{formatPrice(total)} ฿</span>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* Notes */}
          <div className="space-y-2">
            <Label>หมายเหตุ</Label>
            <Textarea
              placeholder="หมายเหตุเพิ่มเติม..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isSendingToChat}>
            {isSaving ? (
              <><Loader2 className="h-4 w-4 animate-spin mr-1" /> กำลังสร้าง...</>
            ) : (
              "สร้างเอกสาร"
            )}
          </Button>
          {conversationId && platform && (
            <Button onClick={handleSaveAndSend} disabled={isSaving || isSendingToChat} variant="default" className="bg-green-600 hover:bg-green-700">
              {isSendingToChat ? (
                <><Loader2 className="h-4 w-4 animate-spin mr-1" /> กำลังส่ง...</>
              ) : (
                <><Send className="h-4 w-4 mr-1" /> สร้างและส่งในแชท</>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
