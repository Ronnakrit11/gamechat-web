"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Landmark, Star } from "lucide-react"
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
import { Switch } from "@/components/ui/switch"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { bankAccountApi, type BankAccount } from "@/lib/api"

export default function ERPBankAccountsPage() {
  const [accounts, setAccounts] = React.useState<BankAccount[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<BankAccount | null>(null)

  const [form, setForm] = React.useState({
    name: "",
    bankName: "",
    accountNumber: "",
    accountType: "savings",
    balance: "",
    isDefault: false,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await bankAccountApi.list()
    if (res.data) setAccounts(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const resetForm = () => {
    setForm({ name: "", bankName: "", accountNumber: "", accountType: "savings", balance: "", isDefault: false })
    setEditing(null)
  }

  const handleCreate = () => { resetForm(); setShowDialog(true) }

  const handleEdit = (ba: BankAccount) => {
    setEditing(ba)
    setForm({
      name: ba.name,
      bankName: ba.bankName,
      accountNumber: ba.accountNumber,
      accountType: ba.accountType,
      balance: ba.balance.toString(),
      isDefault: ba.isDefault,
    })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อบัญชี"); return }

    const data = {
      name: form.name,
      bankName: form.bankName,
      accountNumber: form.accountNumber,
      accountType: form.accountType,
      balance: form.balance ? parseFloat(form.balance) : 0,
      isDefault: form.isDefault,
    }

    if (editing) {
      const res = await bankAccountApi.update(editing.id, data)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขบัญชีสำเร็จ")
    } else {
      const res = await bankAccountApi.create(data)
      if (res.error) { toast.error("เพิ่มบัญชีไม่สำเร็จ"); return }
      toast.success("เพิ่มบัญชีสำเร็จ")
    }
    setShowDialog(false)
    resetForm()
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบบัญชีนี้?")) return
    const res = await bankAccountApi.delete(id)
    if (res.error) { toast.error("ลบไม่สำเร็จ"); return }
    toast.success("ลบบัญชีสำเร็จ")
    fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>บัญชีธนาคาร</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">บัญชีธนาคาร</h1>
            <p className="text-muted-foreground">จัดการบัญชีธนาคารสำหรับรับ-จ่ายเงิน</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มบัญชี</Button>
        </div>

        <Card>
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">ยอดรวมทุกบัญชี</p>
            <p className="text-2xl font-bold">{formatPrice(totalBalance)}</p>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : accounts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีบัญชีธนาคาร</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((ba) => (
              <Card key={ba.id} className={ba.isDefault ? "border-primary/50" : ""}>
                <CardHeader className="flex flex-row items-start justify-between pb-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="h-5 w-5 text-primary" />
                    <div>
                      <CardTitle className="text-base">{ba.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">{ba.bankName}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {ba.isDefault && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(ba)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(ba.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(ba.balance)}</p>
                  <div className="flex gap-2 mt-2 text-xs text-muted-foreground">
                    <span>{ba.accountNumber || "ไม่ระบุเลขบัญชี"}</span>
                    <span>·</span>
                    <span>{ba.accountType === "savings" ? "ออมทรัพย์" : ba.accountType === "current" ? "กระแสรายวัน" : ba.accountType}</span>
                  </div>
                  {!ba.isActive && <Badge variant="destructive" className="mt-2">ปิดใช้งาน</Badge>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขบัญชี" : "เพิ่มบัญชีธนาคาร"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ชื่อบัญชี</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น บัญชีหลัก" />
            </div>
            <div>
              <Label>ธนาคาร</Label>
              <Input value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} placeholder="เช่น กสิกรไทย, กรุงเทพ" />
            </div>
            <div>
              <Label>เลขบัญชี</Label>
              <Input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} placeholder="xxx-x-xxxxx-x" />
            </div>
            <div>
              <Label>ประเภทบัญชี</Label>
              <Select value={form.accountType} onValueChange={(v) => setForm({ ...form, accountType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="savings">ออมทรัพย์</SelectItem>
                  <SelectItem value="current">กระแสรายวัน</SelectItem>
                  <SelectItem value="fixed">ฝากประจำ</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>ยอดเงินเริ่มต้น (บาท)</Label>
              <Input type="number" value={form.balance} onChange={(e) => setForm({ ...form, balance: e.target.value })} placeholder="0.00" />
            </div>
            <div className="flex items-center justify-between">
              <Label>บัญชีหลัก (Default)</Label>
              <Switch checked={form.isDefault} onCheckedChange={(v) => setForm({ ...form, isDefault: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "เพิ่มบัญชี"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
