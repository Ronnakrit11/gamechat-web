"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight, Filter, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  financeApi, financeCategoryApi, bankAccountApi,
  type FinanceTransaction, type FinanceCategory, type BankAccount,
} from "@/lib/api"

export default function ERPFinancePage() {
  const [transactions, setTransactions] = React.useState<FinanceTransaction[]>([])
  const [categories, setCategories] = React.useState<FinanceCategory[]>([])
  const [bankAccounts, setBankAccounts] = React.useState<BankAccount[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editingTx, setEditingTx] = React.useState<FinanceTransaction | null>(null)
  const [filterType, setFilterType] = React.useState<string>("all")
  const [filterCategory, setFilterCategory] = React.useState<string>("all")
  const [searchTerm, setSearchTerm] = React.useState("")

  // Form state
  const [form, setForm] = React.useState({
    type: "income" as string,
    categoryId: "",
    bankAccountId: "",
    description: "",
    amount: "",
    transactionDate: new Date().toISOString().split("T")[0],
    paymentMethod: "cash",
    notes: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [txRes, catRes, baRes] = await Promise.all([
      financeApi.list(),
      financeCategoryApi.list(),
      bankAccountApi.list(),
    ])
    if (txRes.data) setTransactions(txRes.data)
    if (catRes.data) setCategories(catRes.data)
    if (baRes.data) setBankAccounts(baRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const resetForm = () => {
    setForm({
      type: "income", categoryId: "", bankAccountId: "", description: "",
      amount: "", transactionDate: new Date().toISOString().split("T")[0],
      paymentMethod: "cash", notes: "",
    })
    setEditingTx(null)
  }

  const handleCreate = () => {
    resetForm()
    setShowDialog(true)
  }

  const handleEdit = (tx: FinanceTransaction) => {
    setEditingTx(tx)
    setForm({
      type: tx.type,
      categoryId: tx.categoryId || "",
      bankAccountId: tx.bankAccountId || "",
      description: tx.description,
      amount: tx.amount.toString(),
      transactionDate: tx.transactionDate?.split("T")[0] || "",
      paymentMethod: tx.paymentMethod || "cash",
      notes: tx.notes || "",
    })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.description || !form.amount || parseFloat(form.amount) <= 0) {
      toast.error("กรุณากรอกรายละเอียดและจำนวนเงิน")
      return
    }

    const data = {
      type: form.type,
      categoryId: form.categoryId === "none" ? "" : form.categoryId,
      bankAccountId: form.bankAccountId === "none" ? "" : form.bankAccountId,
      description: form.description,
      amount: parseFloat(form.amount),
      transactionDate: form.transactionDate,
      paymentMethod: form.paymentMethod,
      notes: form.notes,
    }

    if (editingTx) {
      const res = await financeApi.update(editingTx.id, data as Partial<FinanceTransaction>)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขรายการสำเร็จ")
    } else {
      const res = await financeApi.create(data)
      if (res.error) { toast.error("เพิ่มรายการไม่สำเร็จ"); return }
      toast.success("เพิ่มรายการสำเร็จ")
    }
    setShowDialog(false)
    resetForm()
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบรายการนี้?")) return
    const res = await financeApi.delete(id)
    if (res.error) { toast.error("ลบไม่สำเร็จ"); return }
    toast.success("ลบรายการสำเร็จ")
    fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  const filtered = transactions.filter((tx) => {
    if (filterType !== "all" && tx.type !== filterType) return false
    if (filterCategory !== "all" && tx.categoryId !== filterCategory) return false
    if (searchTerm && !tx.description.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const totalIncome = filtered.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0)
  const totalExpense = filtered.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0)

  const filteredCategories = form.type ? categories.filter(c => c.type === form.type) : categories

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>รายรับ-รายจ่าย</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">รายรับ-รายจ่าย</h1>
            <p className="text-muted-foreground">บันทึกและจัดการรายรับรายจ่ายทั้งหมด</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มรายการ</Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">รายรับ</p>
              <p className="text-xl font-bold text-green-600">{formatPrice(totalIncome)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">รายจ่าย</p>
              <p className="text-xl font-bold text-red-600">{formatPrice(totalExpense)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">สุทธิ</p>
              <p className={`text-xl font-bold ${totalIncome - totalExpense >= 0 ? "text-green-600" : "text-red-600"}`}>
                {formatPrice(totalIncome - totalExpense)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ค้นหารายการ..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทั้งหมด</SelectItem>
              <SelectItem value="income">รายรับ</SelectItem>
              <SelectItem value="expense">รายจ่าย</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="หมวดหมู่" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกหมวดหมู่</SelectItem>
              {categories.map(c => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการ</div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">วันที่</th>
                  <th className="text-left p-3">ประเภท</th>
                  <th className="text-left p-3">รายละเอียด</th>
                  <th className="text-left p-3">หมวดหมู่</th>
                  <th className="text-left p-3">ช่องทาง</th>
                  <th className="text-right p-3">จำนวนเงิน</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 whitespace-nowrap">{tx.transactionDate?.split("T")[0]}</td>
                    <td className="p-3">
                      {tx.type === "income" ? (
                        <Badge variant="default" className="bg-green-100 text-green-700 hover:bg-green-100">รายรับ</Badge>
                      ) : (
                        <Badge variant="default" className="bg-red-100 text-red-700 hover:bg-red-100">รายจ่าย</Badge>
                      )}
                    </td>
                    <td className="p-3">{tx.description}</td>
                    <td className="p-3">
                      {tx.categoryName ? (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tx.categoryColor || "#94a3b8" }} />
                          {tx.categoryName}
                        </span>
                      ) : <span className="text-muted-foreground">-</span>}
                    </td>
                    <td className="p-3 text-muted-foreground">{tx.paymentMethod || "-"}</td>
                    <td className={`p-3 text-right font-semibold ${tx.type === "income" ? "text-green-600" : "text-red-600"}`}>
                      {tx.type === "income" ? "+" : "-"}{formatPrice(tx.amount)}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(tx)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(tx.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTx ? "แก้ไขรายการ" : "เพิ่มรายการ"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ประเภท</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v, categoryId: "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">รายรับ</SelectItem>
                  <SelectItem value="expense">รายจ่าย</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>รายละเอียด</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="เช่น ค่ารักษา, ค่าเช่า" />
            </div>
            <div>
              <Label>จำนวนเงิน (บาท)</Label>
              <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0.00" />
            </div>
            <div>
              <Label>วันที่</Label>
              <Input type="date" value={form.transactionDate} onChange={(e) => setForm({ ...form, transactionDate: e.target.value })} />
            </div>
            <div>
              <Label>หมวดหมู่</Label>
              <Select value={form.categoryId || "none"} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกหมวดหมู่" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {filteredCategories.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="หมายเหตุเพิ่มเติม" rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editingTx ? "บันทึก" : "เพิ่มรายการ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
