"use client"

import * as React from "react"
import { Plus, Search, Receipt, DollarSign, CreditCard, Banknote, QrCode } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { spaBillingApi, type SpaBilling } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function SpaBillingPage() {
  const { selectedBranchId } = useSpaBranch()
  const [billings, setBillings] = React.useState<SpaBilling[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [isPayOpen, setIsPayOpen] = React.useState(false)
  const [isDetailOpen, setIsDetailOpen] = React.useState(false)
  const [selectedBilling, setSelectedBilling] = React.useState<SpaBilling | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [paymentMethod, setPaymentMethod] = React.useState("cash")

  const [formData, setFormData] = React.useState({
    customerName: "", subtotal: 0, discountAmount: 0, discountNote: "", vatRate: 7, paymentMethod: "cash", notes: "",
    items: [{ name: "", quantity: 1, unitPrice: 0 }] as { name: string; quantity: number; unitPrice: number }[],
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await spaBillingApi.list()
    if (res.data) setBillings(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const filtered = billings.filter((b) =>
    b.customerName.toLowerCase().includes(search.toLowerCase()) ||
    b.receiptNumber.toLowerCase().includes(search.toLowerCase())
  )

  const totalRevenue = billings.filter(b => b.status === "paid").reduce((sum, b) => sum + b.total, 0)
  const unpaidCount = billings.filter(b => b.status === "unpaid").length

  const addItem = () => setFormData({ ...formData, items: [...formData.items, { name: "", quantity: 1, unitPrice: 0 }] })
  const removeItem = (idx: number) => setFormData({ ...formData, items: formData.items.filter((_, i) => i !== idx) })
  const updateItem = (idx: number, field: string, value: string | number) => {
    const items = [...formData.items]
    items[idx] = { ...items[idx], [field]: value }
    setFormData({ ...formData, items })
  }

  const calcSubtotal = () => formData.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)

  const handleCreate = async () => {
    if (!formData.customerName) { toast.error("กรุณากรอกชื่อลูกค้า"); return }
    setIsSaving(true)
    const subtotal = calcSubtotal()
    const res = await spaBillingApi.create({
      customerName: formData.customerName,
      subtotal,
      discountAmount: formData.discountAmount,
      discountNote: formData.discountNote,
      vatRate: formData.vatRate,
      paymentMethod: formData.paymentMethod,
      notes: formData.notes,
      items: formData.items.filter(i => i.name),
    })
    if (res.error) toast.error("สร้างไม่สำเร็จ: " + res.error)
    else { toast.success("สร้างใบเสร็จสำเร็จ"); fetchData(); setIsCreateOpen(false) }
    setIsSaving(false)
  }

  const handlePay = async () => {
    if (!selectedBilling) return
    setIsSaving(true)
    const res = await spaBillingApi.pay(selectedBilling.id, paymentMethod)
    if (res.error) toast.error("ชำระไม่สำเร็จ: " + res.error)
    else { toast.success("ชำระเงินสำเร็จ"); fetchData(); setIsPayOpen(false) }
    setIsSaving(false)
  }

  const openDetail = async (id: string) => {
    const res = await spaBillingApi.get(id)
    if (res.data) { setSelectedBilling(res.data); setIsDetailOpen(true) }
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH").format(p)
  const formatDate = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

  const payMethodLabel: Record<string, string> = { cash: "เงินสด", transfer: "โอนเงิน", credit_card: "บัตรเครดิต", promptpay: "พร้อมเพย์" }
  const payMethodIcon: Record<string, React.ReactNode> = {
    cash: <Banknote className="h-3 w-3" />, transfer: <CreditCard className="h-3 w-3" />,
    credit_card: <CreditCard className="h-3 w-3" />, promptpay: <QrCode className="h-3 w-3" />,
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ใบเสร็จสปา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">ใบเสร็จทั้งหมด</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{billings.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">รายได้รวม</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-green-600">{formatPrice(totalRevenue)} ฿</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">ยังไม่ชำระ</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-orange-600">{unpaidCount}</div></CardContent>
          </Card>
        </div>

        <div className="flex items-center justify-between">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="ค้นหาใบเสร็จ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Button onClick={() => {
            setFormData({ customerName: "", subtotal: 0, discountAmount: 0, discountNote: "", vatRate: 7, paymentMethod: "cash", notes: "", items: [{ name: "", quantity: 1, unitPrice: 0 }] })
            setIsCreateOpen(true)
          }}><Plus className="h-4 w-4 mr-2" />สร้างใบเสร็จ</Button>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>เลขที่</TableHead>
                <TableHead>ลูกค้า</TableHead>
                <TableHead>ยอดรวม</TableHead>
                <TableHead>วิธีชำระ</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>วันที่</TableHead>
                <TableHead className="w-[100px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <Receipt className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบใบเสร็จ
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((b) => (
                  <TableRow key={b.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openDetail(b.id)}>
                    <TableCell className="font-mono text-xs">{b.receiptNumber}</TableCell>
                    <TableCell className="font-medium">{b.customerName}</TableCell>
                    <TableCell>{formatPrice(b.total)} ฿</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-xs">
                        {payMethodIcon[b.paymentMethod]}{payMethodLabel[b.paymentMethod] || b.paymentMethod}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={b.status === "paid" ? "default" : "outline"}>
                        {b.status === "paid" ? "ชำระแล้ว" : "ยังไม่ชำระ"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{formatDate(b.createdAt)}</TableCell>
                    <TableCell>
                      {b.status === "unpaid" && (
                        <Button size="sm" variant="default" className="h-7 text-xs" onClick={(e) => {
                          e.stopPropagation()
                          setSelectedBilling(b)
                          setPaymentMethod("cash")
                          setIsPayOpen(true)
                        }}>
                          <DollarSign className="h-3 w-3 mr-1" />ชำระ
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create Billing Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>สร้างใบเสร็จใหม่</DialogTitle>
            <DialogDescription>กรอกรายการบริการ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อลูกค้า *</Label>
              <Input value={formData.customerName} onChange={(e) => setFormData({ ...formData, customerName: e.target.value })} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>รายการ</Label>
                <Button variant="outline" size="sm" onClick={addItem} className="h-7 text-xs"><Plus className="h-3 w-3 mr-1" />เพิ่มรายการ</Button>
              </div>
              {formData.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-5">
                    <Input placeholder="ชื่อรายการ" value={item.name} onChange={(e) => updateItem(idx, "name", e.target.value)} className="h-8 text-sm" />
                  </div>
                  <div className="col-span-2">
                    <Input type="number" placeholder="จำนวน" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))} className="h-8 text-sm" min={1} />
                  </div>
                  <div className="col-span-3">
                    <Input type="number" placeholder="ราคา" value={item.unitPrice} onChange={(e) => updateItem(idx, "unitPrice", Number(e.target.value))} className="h-8 text-sm" min={0} />
                  </div>
                  <div className="col-span-2 text-right">
                    <span className="text-sm font-medium">{formatPrice(item.quantity * item.unitPrice)}</span>
                    {formData.items.length > 1 && (
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0 ml-1 text-destructive" onClick={() => removeItem(idx)}>×</Button>
                    )}
                  </div>
                </div>
              ))}
              <div className="text-right text-sm font-medium">ยอดรวม: {formatPrice(calcSubtotal())} ฿</div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>ส่วนลด (฿)</Label>
                <Input type="number" value={formData.discountAmount} onChange={(e) => setFormData({ ...formData, discountAmount: Number(e.target.value) })} min={0} />
              </div>
              <div className="space-y-2">
                <Label>VAT (%)</Label>
                <Input type="number" value={formData.vatRate} onChange={(e) => setFormData({ ...formData, vatRate: Number(e.target.value) })} min={0} />
              </div>
              <div className="space-y-2">
                <Label>วิธีชำระ</Label>
                <Select value={formData.paymentMethod} onValueChange={(v) => setFormData({ ...formData, paymentMethod: v })}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cash">เงินสด</SelectItem>
                    <SelectItem value="transfer">โอนเงิน</SelectItem>
                    <SelectItem value="credit_card">บัตรเครดิต</SelectItem>
                    <SelectItem value="promptpay">พร้อมเพย์</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleCreate} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "สร้างใบเสร็จ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pay Dialog */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>ชำระเงิน</DialogTitle>
            <DialogDescription>ใบเสร็จ {selectedBilling?.receiptNumber} — {formatPrice(selectedBilling?.total || 0)} ฿</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Label>วิธีชำระเงิน</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">เงินสด</SelectItem>
                <SelectItem value="transfer">โอนเงิน</SelectItem>
                <SelectItem value="credit_card">บัตรเครดิต</SelectItem>
                <SelectItem value="promptpay">พร้อมเพย์</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPayOpen(false)}>ยกเลิก</Button>
            <Button onClick={handlePay} disabled={isSaving}>{isSaving ? "กำลังชำระ..." : "ยืนยันชำระเงิน"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>ใบเสร็จ {selectedBilling?.receiptNumber}</DialogTitle>
          </DialogHeader>
          {selectedBilling && (
            <div className="space-y-4 py-4">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">ลูกค้า</span>
                <span className="font-medium">{selectedBilling.customerName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">สถานะ</span>
                <Badge variant={selectedBilling.status === "paid" ? "default" : "outline"}>
                  {selectedBilling.status === "paid" ? "ชำระแล้ว" : "ยังไม่ชำระ"}
                </Badge>
              </div>
              <Separator />
              {selectedBilling.items && selectedBilling.items.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">รายการ</p>
                  {selectedBilling.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span>{item.name} x{item.quantity}</span>
                      <span>{formatPrice(item.total)} ฿</span>
                    </div>
                  ))}
                </div>
              )}
              <Separator />
              <div className="space-y-1 text-sm">
                <div className="flex justify-between"><span>ยอดรวม</span><span>{formatPrice(selectedBilling.subtotal)} ฿</span></div>
                {selectedBilling.discountAmount > 0 && (
                  <div className="flex justify-between text-red-500"><span>ส่วนลด</span><span>-{formatPrice(selectedBilling.discountAmount)} ฿</span></div>
                )}
                {selectedBilling.vatAmount > 0 && (
                  <div className="flex justify-between"><span>VAT ({selectedBilling.vatRate}%)</span><span>{formatPrice(selectedBilling.vatAmount)} ฿</span></div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-base"><span>รวมทั้งสิ้น</span><span>{formatPrice(selectedBilling.total)} ฿</span></div>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>วิธีชำระ: {payMethodLabel[selectedBilling.paymentMethod] || selectedBilling.paymentMethod}</span>
                <span>{formatDate(selectedBilling.createdAt)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
