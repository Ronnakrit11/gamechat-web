"use client"

import * as React from "react"
import { Plus, CreditCard, Banknote, QrCode, ArrowRightLeft, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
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
import { paymentApi, bankAccountApi, type PaymentRecord, type BankAccount } from "@/lib/api"

const methodLabels: Record<string, string> = {
  cash: "เงินสด",
  transfer: "โอนเงิน",
  credit_card: "บัตรเครดิต",
  qr: "QR Code",
}

const methodIcons: Record<string, React.ReactNode> = {
  cash: <Banknote className="h-4 w-4" />,
  transfer: <ArrowRightLeft className="h-4 w-4" />,
  credit_card: <CreditCard className="h-4 w-4" />,
  qr: <QrCode className="h-4 w-4" />,
}

export default function ERPPaymentsPage() {
  const [payments, setPayments] = React.useState<PaymentRecord[]>([])
  const [bankAccounts, setBankAccounts] = React.useState<BankAccount[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [filterMethod, setFilterMethod] = React.useState("all")
  const [searchTerm, setSearchTerm] = React.useState("")

  const [form, setForm] = React.useState({
    customerName: "",
    amount: "",
    paymentMethod: "cash",
    bankAccountId: "",
    referenceType: "",
    referenceId: "",
    notes: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [payRes, baRes] = await Promise.all([
      paymentApi.list(),
      bankAccountApi.list(),
    ])
    if (payRes.data) setPayments(payRes.data)
    if (baRes.data) setBankAccounts(baRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => {
    setForm({ customerName: "", amount: "", paymentMethod: "cash", bankAccountId: "", referenceType: "", referenceId: "", notes: "" })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.amount || parseFloat(form.amount) <= 0) {
      toast.error("กรุณากรอกจำนวนเงิน")
      return
    }
    const res = await paymentApi.create({
      customerName: form.customerName,
      amount: parseFloat(form.amount),
      paymentMethod: form.paymentMethod,
      bankAccountId: form.bankAccountId === "none" ? undefined : form.bankAccountId || undefined,
      referenceType: form.referenceType || undefined,
      referenceId: form.referenceId || undefined,
      notes: form.notes || undefined,
    })
    if (res.error) { toast.error("บันทึกไม่สำเร็จ"); return }
    toast.success("บันทึกการชำระเงินสำเร็จ")
    setShowDialog(false)
    fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatDate = (d: string) => { try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d } }

  const filtered = payments.filter((p) => {
    if (filterMethod !== "all" && p.paymentMethod !== filterMethod) return false
    if (searchTerm && !p.customerName.toLowerCase().includes(searchTerm.toLowerCase()) && !p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const totalAmount = filtered.reduce((s, p) => s + p.amount, 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>บันทึกการชำระเงิน</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">บันทึกการชำระเงิน</h1>
            <p className="text-muted-foreground">บันทึกการรับเงินจากลูกค้า</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> บันทึกการชำระ</Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">ยอดรวม ({filtered.length} รายการ)</p>
            <p className="text-2xl font-bold text-green-600">{formatPrice(totalAmount)}</p>
          </CardContent>
        </Card>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ค้นหาชื่อลูกค้า / เลขใบเสร็จ..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
          </div>
          <Select value={filterMethod} onValueChange={setFilterMethod}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกช่องทาง</SelectItem>
              <SelectItem value="cash">เงินสด</SelectItem>
              <SelectItem value="transfer">โอนเงิน</SelectItem>
              <SelectItem value="credit_card">บัตรเครดิต</SelectItem>
              <SelectItem value="qr">QR Code</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการชำระเงิน</div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">เลขที่</th>
                  <th className="text-left p-3">วันที่</th>
                  <th className="text-left p-3">ลูกค้า</th>
                  <th className="text-left p-3">ช่องทาง</th>
                  <th className="text-left p-3">บัญชี</th>
                  <th className="text-right p-3">จำนวนเงิน</th>
                  <th className="text-left p-3">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-mono text-xs">{p.receiptNumber}</td>
                    <td className="p-3 whitespace-nowrap text-xs">{formatDate(p.paymentDate)}</td>
                    <td className="p-3">{p.customerName || "-"}</td>
                    <td className="p-3">
                      <span className="inline-flex items-center gap-1.5">
                        {methodIcons[p.paymentMethod]}
                        {methodLabels[p.paymentMethod] || p.paymentMethod}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground">{p.bankName || "-"}</td>
                    <td className="p-3 text-right font-semibold text-green-600">{formatPrice(p.amount)}</td>
                    <td className="p-3">
                      <Badge variant={p.status === "completed" ? "default" : "secondary"}>
                        {p.status === "completed" ? "สำเร็จ" : p.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>บันทึกการชำระเงิน</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ชื่อลูกค้า</Label>
              <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="ชื่อลูกค้า" />
            </div>
            <div>
              <Label>จำนวนเงิน (บาท)</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
            </div>
            <div>
              <Label>ช่องทางชำระ</Label>
              <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">เงินสด</SelectItem>
                  <SelectItem value="transfer">โอนเงิน</SelectItem>
                  <SelectItem value="credit_card">บัตรเครดิต</SelectItem>
                  <SelectItem value="qr">QR Code</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>บัญชีธนาคาร</Label>
              <Select value={form.bankAccountId || "none"} onValueChange={(v) => setForm({ ...form, bankAccountId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกบัญชี" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {bankAccounts.map(ba => (
                    <SelectItem key={ba.id} value={ba.id}>{ba.name} ({ba.bankName})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>บันทึก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
