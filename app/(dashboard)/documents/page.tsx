"use client"

import * as React from "react"
import { Plus, Search, FileText, Download, Trash2, MoreHorizontal, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  documentApi,
  productApi,
  companyInfoApi,
  type Document as DocType,
  type DocumentItem,
  type Product,
  type CompanyInfo2,
} from "@/lib/api"
import { generatePDF, loadImageAsBase64 } from "@/lib/pdf-generator"

const DOC_TYPE_LABELS: Record<string, string> = {
  quotation: "ใบเสนอราคา",
  invoice: "ใบเรียกเก็บเงิน",
  receipt: "ใบเสร็จรับเงิน",
}

export default function DocumentsPage() {
  const [documents, setDocuments] = React.useState<DocType[]>([])
  const [products, setProducts] = React.useState<Product[]>([])
  const [companyInfo, setCompanyInfo] = React.useState<CompanyInfo2 | null>(null)
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isViewDialogOpen, setIsViewDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [viewingDocument, setViewingDocument] = React.useState<DocType | null>(null)
  const [deletingDocument, setDeletingDocument] = React.useState<DocType | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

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

  const fetchDocuments = async () => {
    setIsLoading(true)
    const response = await documentApi.list()
    if (response.data) {
      setDocuments(response.data)
    } else if (response.error) {
      toast.error("โหลดเอกสารไม่สำเร็จ: " + response.error)
    }
    setIsLoading(false)
  }

  const fetchProducts = async () => {
    const response = await productApi.list()
    if (response.data) {
      setProducts(response.data.filter((p) => p.isActive))
    }
  }

  const fetchCompanyInfo = async () => {
    const response = await companyInfoApi.get()
    if (response.data) {
      setCompanyInfo(response.data)
    }
  }

  React.useEffect(() => {
    fetchDocuments()
    fetchProducts()
    fetchCompanyInfo()
  }, [])

  const filteredDocuments = React.useMemo(() => {
    return documents.filter(
      (doc) =>
        doc.documentNumber.toLowerCase().includes(search.toLowerCase()) ||
        doc.customerName.toLowerCase().includes(search.toLowerCase())
    )
  }, [documents, search])

  const subtotal = React.useMemo(() => {
    return formData.items.reduce((sum, item) => sum + item.total, 0)
  }, [formData.items])

  const vatAmount = React.useMemo(() => {
    return subtotal * 0.07
  }, [subtotal])

  const total = React.useMemo(() => {
    return subtotal + vatAmount
  }, [subtotal, vatAmount])

  const openCreateDialog = () => {
    setFormData({
      documentType: "quotation",
      customerName: "",
      customerAddress: "",
      customerPhone: "",
      customerEmail: "",
      items: [],
      notes: "",
    })
    setIsDialogOpen(true)
  }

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

  const handleSave = async () => {
    if (!formData.customerName) {
      toast.error("กรุณากรอกชื่อลูกค้า")
      return
    }
    if (formData.items.length === 0) {
      toast.error("กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการ")
      return
    }

    setIsSaving(true)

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
    } else {
      toast.success("สร้างเอกสารสำเร็จ")
      fetchDocuments()
      setIsDialogOpen(false)
    }

    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingDocument) return

    setIsSaving(true)
    const response = await documentApi.delete(deletingDocument.id)
    if (response.error) {
      toast.error("ลบเอกสารไม่สำเร็จ: " + response.error)
    } else {
      toast.success("ลบเอกสารสำเร็จ")
      fetchDocuments()
      setIsDeleteDialogOpen(false)
    }
    setIsSaving(false)
  }

  const handleDownloadPDF = async (doc: DocType) => {
    try {
      let logoBase64: string | null = null
      console.log("[PDF] companyInfo logoUrl:", companyInfo?.logoUrl)
      if (companyInfo?.logoUrl) {
        logoBase64 = await loadImageAsBase64(companyInfo.logoUrl)
        console.log("[PDF] logoBase64 loaded:", logoBase64 ? `${logoBase64.substring(0, 50)}...` : "null")
      }
      await generatePDF(doc, companyInfo, logoBase64)
      toast.success("ดาวน์โหลด PDF สำเร็จ")
    } catch (err) {
      toast.error("สร้าง PDF ไม่สำเร็จ")
      console.error(err)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("th-TH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(price)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>เอกสาร</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">เอกสาร</h1>
            <p className="text-muted-foreground">ใบเสนอราคา, ใบเรียกเก็บเงิน, ใบเสร็จรับเงิน</p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            สร้างเอกสาร
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="ค้นหาเลขที่เอกสาร, ชื่อลูกค้า..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>เลขที่เอกสาร</TableHead>
                <TableHead>ประเภท</TableHead>
                <TableHead>ลูกค้า</TableHead>
                <TableHead className="text-right">ยอดรวม</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>วันที่</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    กำลังโหลด...
                  </TableCell>
                </TableRow>
              ) : filteredDocuments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    ไม่พบเอกสาร
                  </TableCell>
                </TableRow>
              ) : (
                filteredDocuments.map((doc) => (
                  <TableRow key={doc.id}>
                    <TableCell className="font-medium font-mono">{doc.documentNumber}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {DOC_TYPE_LABELS[doc.documentType] || doc.documentType}
                      </Badge>
                    </TableCell>
                    <TableCell>{doc.customerName || "-"}</TableCell>
                    <TableCell className="text-right">{formatPrice(doc.total)} ฿</TableCell>
                    <TableCell>
                      <Badge variant={doc.status === "draft" ? "secondary" : "default"}>
                        {doc.status === "draft" ? "แบบร่าง" : doc.status === "sent" ? "ส่งแล้ว" : doc.status === "paid" ? "ชำระแล้ว" : doc.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(doc.createdAt)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setViewingDocument(doc); setIsViewDialogOpen(true) }}>
                            <Eye className="h-4 w-4 mr-2" />
                            ดูรายละเอียด
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDownloadPDF(doc)}>
                            <Download className="h-4 w-4 mr-2" />
                            ดาวน์โหลด PDF
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => { setDeletingDocument(doc); setIsDeleteDialogOpen(true) }}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            ลบ
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create Document Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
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

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? "กำลังสร้าง..." : "สร้างเอกสาร"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Document Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {viewingDocument && DOC_TYPE_LABELS[viewingDocument.documentType]} - {viewingDocument?.documentNumber}
            </DialogTitle>
          </DialogHeader>

          {viewingDocument && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">ลูกค้า:</span>
                  <p className="font-medium">{viewingDocument.customerName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">เบอร์โทร:</span>
                  <p className="font-medium">{viewingDocument.customerPhone || "-"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">อีเมล:</span>
                  <p className="font-medium">{viewingDocument.customerEmail || "-"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">ที่อยู่:</span>
                  <p className="font-medium">{viewingDocument.customerAddress || "-"}</p>
                </div>
              </div>

              <Separator />

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>รายการ</TableHead>
                    <TableHead className="text-right">จำนวน</TableHead>
                    <TableHead className="text-right">ราคา/หน่วย</TableHead>
                    <TableHead className="text-right">รวม</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewingDocument.items?.map((item, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        <div>{item.name}</div>
                        {item.description && <div className="text-xs text-muted-foreground">{item.description}</div>}
                      </TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatPrice(item.unitPrice)}</TableCell>
                      <TableCell className="text-right">{formatPrice(item.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="border rounded-lg p-3 space-y-1 bg-muted/30">
                <div className="flex justify-between text-sm">
                  <span>ยอดรวมก่อน VAT</span>
                  <span>{formatPrice(viewingDocument.subtotal)} ฿</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>VAT {viewingDocument.vatRate}%</span>
                  <span>{formatPrice(viewingDocument.vatAmount)} ฿</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>ยอดรวมทั้งสิ้น</span>
                  <span>{formatPrice(viewingDocument.total)} ฿</span>
                </div>
              </div>

              {viewingDocument.notes && (
                <div>
                  <span className="text-sm text-muted-foreground">หมายเหตุ:</span>
                  <p className="text-sm">{viewingDocument.notes}</p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
              ปิด
            </Button>
            {viewingDocument && (
              <Button onClick={() => handleDownloadPDF(viewingDocument)}>
                <Download className="h-4 w-4 mr-2" />
                ดาวน์โหลด PDF
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบเอกสาร</DialogTitle>
            <DialogDescription>
              คุณต้องการลบเอกสาร &quot;{deletingDocument?.documentNumber}&quot; หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
              {isSaving ? "กำลังลบ..." : "ลบ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
