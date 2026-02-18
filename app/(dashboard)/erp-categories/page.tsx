"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { financeCategoryApi, type FinanceCategory } from "@/lib/api"

const colorOptions = [
  { value: "#22c55e", label: "เขียว" },
  { value: "#ef4444", label: "แดง" },
  { value: "#3b82f6", label: "น้ำเงิน" },
  { value: "#f59e0b", label: "เหลือง" },
  { value: "#8b5cf6", label: "ม่วง" },
  { value: "#ec4899", label: "ชมพู" },
  { value: "#06b6d4", label: "ฟ้า" },
  { value: "#f97316", label: "ส้ม" },
  { value: "#6366f1", label: "คราม" },
  { value: "#94a3b8", label: "เทา" },
]

export default function ERPCategoriesPage() {
  const [categories, setCategories] = React.useState<FinanceCategory[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<FinanceCategory | null>(null)
  const [filterType, setFilterType] = React.useState("all")

  const [form, setForm] = React.useState({
    name: "",
    type: "income" as string,
    color: "#6366f1",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await financeCategoryApi.list()
    if (res.data) setCategories(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const resetForm = () => {
    setForm({ name: "", type: "income", color: "#6366f1" })
    setEditing(null)
  }

  const handleCreate = () => { resetForm(); setShowDialog(true) }

  const handleEdit = (cat: FinanceCategory) => {
    setEditing(cat)
    setForm({ name: cat.name, type: cat.type, color: cat.color || "#6366f1" })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อหมวดหมู่"); return }

    if (editing) {
      const res = await financeCategoryApi.update(editing.id, { name: form.name, type: form.type as "income" | "expense", color: form.color })
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขหมวดหมู่สำเร็จ")
    } else {
      const res = await financeCategoryApi.create({ name: form.name, type: form.type, color: form.color })
      if (res.error) { toast.error("เพิ่มหมวดหมู่ไม่สำเร็จ"); return }
      toast.success("เพิ่มหมวดหมู่สำเร็จ")
    }
    setShowDialog(false)
    resetForm()
    fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบหมวดหมู่นี้?")) return
    const res = await financeCategoryApi.delete(id)
    if (res.error) { toast.error("ลบไม่สำเร็จ"); return }
    toast.success("ลบหมวดหมู่สำเร็จ")
    fetchData()
  }

  const filtered = filterType === "all" ? categories : categories.filter(c => c.type === filterType)
  const incomeCount = categories.filter(c => c.type === "income").length
  const expenseCount = categories.filter(c => c.type === "expense").length

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>หมวดหมู่การเงิน</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">หมวดหมู่การเงิน</h1>
            <p className="text-muted-foreground">จัดการหมวดหมู่รายรับและรายจ่าย ({incomeCount} รายรับ, {expenseCount} รายจ่าย)</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มหมวดหมู่</Button>
        </div>

        <div className="flex gap-2">
          <Button variant={filterType === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterType("all")}>ทั้งหมด</Button>
          <Button variant={filterType === "income" ? "default" : "outline"} size="sm" onClick={() => setFilterType("income")}>รายรับ</Button>
          <Button variant={filterType === "expense" ? "default" : "outline"} size="sm" onClick={() => setFilterType("expense")}>รายจ่าย</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีหมวดหมู่</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between border rounded-lg p-4 hover:bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color || "#6366f1" }} />
                  <div>
                    <p className="font-medium">{cat.name}</p>
                    <Badge variant={cat.type === "income" ? "default" : "destructive"} className="text-xs mt-0.5">
                      {cat.type === "income" ? "รายรับ" : "รายจ่าย"}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(cat)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(cat.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ชื่อหมวดหมู่</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น ค่ารักษา, ค่าเช่า" />
            </div>
            <div>
              <Label>ประเภท</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">รายรับ</SelectItem>
                  <SelectItem value="expense">รายจ่าย</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>สี</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {colorOptions.map((c) => (
                  <button key={c.value} onClick={() => setForm({ ...form, color: c.value })}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${form.color === c.value ? "border-foreground scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: c.value }} title={c.label} />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
