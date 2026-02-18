"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Search, Package, AlertTriangle } from "lucide-react"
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
import { useSearchParams } from "next/navigation"
import {
  inventoryApi, inventoryCategoryApi,
  type InventoryItem, type InventoryCategory,
} from "@/lib/api"

export default function InvItemsPage() {
  const searchParams = useSearchParams()
  const [items, setItems] = React.useState<InventoryItem[]>([])
  const [categories, setCategories] = React.useState<InventoryCategory[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<InventoryItem | null>(null)
  const [filterCategory, setFilterCategory] = React.useState("all")
  const [searchTerm, setSearchTerm] = React.useState("")
  const [lowStockOnly, setLowStockOnly] = React.useState(searchParams.get("lowStock") === "true")

  const [form, setForm] = React.useState({
    name: "", sku: "", description: "", unit: "ชิ้น", categoryId: "",
    costPrice: "", sellingPrice: "", currentStock: "", minStock: "", maxStock: "",
    location: "", barcode: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [itemRes, catRes] = await Promise.all([
      inventoryApi.list({ lowStock: lowStockOnly || undefined }),
      inventoryCategoryApi.list(),
    ])
    if (itemRes.data) setItems(itemRes.data)
    if (catRes.data) setCategories(catRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [lowStockOnly])

  const resetForm = () => {
    setForm({ name: "", sku: "", description: "", unit: "ชิ้น", categoryId: "",
      costPrice: "", sellingPrice: "", currentStock: "", minStock: "", maxStock: "",
      location: "", barcode: "" })
    setEditing(null)
  }

  const handleCreate = () => { resetForm(); setShowDialog(true) }

  const handleEdit = (item: InventoryItem) => {
    setEditing(item)
    setForm({
      name: item.name, sku: item.sku, description: item.description, unit: item.unit,
      categoryId: item.categoryId || "", costPrice: item.costPrice.toString(),
      sellingPrice: item.sellingPrice.toString(), currentStock: item.currentStock.toString(),
      minStock: item.minStock.toString(), maxStock: item.maxStock.toString(),
      location: item.location, barcode: item.barcode,
    })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อสินค้า"); return }
    const data = {
      name: form.name, sku: form.sku, description: form.description, unit: form.unit,
      categoryId: form.categoryId === "none" ? "" : form.categoryId,
      costPrice: parseFloat(form.costPrice) || 0, sellingPrice: parseFloat(form.sellingPrice) || 0,
      currentStock: parseFloat(form.currentStock) || 0, minStock: parseFloat(form.minStock) || 0,
      maxStock: parseFloat(form.maxStock) || 0, location: form.location, barcode: form.barcode,
    }
    if (editing) {
      const res = await inventoryApi.update(editing.id, data)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขสินค้าสำเร็จ")
    } else {
      const res = await inventoryApi.create(data)
      if (res.error) { toast.error("เพิ่มสินค้าไม่สำเร็จ"); return }
      toast.success("เพิ่มสินค้าสำเร็จ")
    }
    setShowDialog(false); resetForm(); fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบสินค้านี้?")) return
    const res = await inventoryApi.delete(id)
    if (res.error) { toast.error("ลบไม่สำเร็จ"); return }
    toast.success("ลบสินค้าสำเร็จ"); fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  const filtered = items.filter((item) => {
    if (filterCategory !== "all" && item.categoryId !== filterCategory) return false
    if (searchTerm && !item.name.toLowerCase().includes(searchTerm.toLowerCase()) && !item.sku.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  const totalValue = filtered.reduce((s, i) => s + i.currentStock * i.costPrice, 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>สินค้า/วัตถุดิบ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">สินค้า/วัตถุดิบ</h1>
            <p className="text-muted-foreground">จัดการรายการสินค้าและวัตถุดิบ ({filtered.length} รายการ · มูลค่า {formatPrice(totalValue)})</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มสินค้า</Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ค้นหาชื่อ / SKU / Barcode..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9" />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="หมวดหมู่" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกหมวดหมู่</SelectItem>
              {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant={lowStockOnly ? "default" : "outline"} size="sm" onClick={() => setLowStockOnly(!lowStockOnly)}>
            <AlertTriangle className="h-4 w-4 mr-1" /> สินค้าใกล้หมด
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีสินค้า</div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">สินค้า</th>
                  <th className="text-left p-3">SKU</th>
                  <th className="text-left p-3">หมวดหมู่</th>
                  <th className="text-right p-3">ต้นทุน</th>
                  <th className="text-right p-3">ราคาขาย</th>
                  <th className="text-right p-3">สต็อก</th>
                  <th className="text-right p-3">มูลค่า</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isLow = item.minStock > 0 && item.currentStock <= item.minStock
                  const isOut = item.currentStock <= 0
                  return (
                    <tr key={item.id} className={`border-t hover:bg-muted/30 ${isLow ? "bg-orange-50/50" : ""}`}>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {isOut && <PackageXIcon />}
                          {isLow && !isOut && <AlertTriangle className="h-4 w-4 text-orange-500" />}
                          <div>
                            <p className="font-medium">{item.name}</p>
                            {item.location && <p className="text-xs text-muted-foreground">📍 {item.location}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-mono text-xs">{item.sku || "-"}</td>
                      <td className="p-3 text-muted-foreground">{item.categoryName || "-"}</td>
                      <td className="p-3 text-right">{formatPrice(item.costPrice)}</td>
                      <td className="p-3 text-right">{formatPrice(item.sellingPrice)}</td>
                      <td className="p-3 text-right">
                        <span className={`font-semibold ${isOut ? "text-red-600" : isLow ? "text-orange-600" : ""}`}>
                          {formatNum(item.currentStock)}
                        </span>
                        <span className="text-muted-foreground text-xs ml-1">{item.unit}</span>
                        {item.minStock > 0 && (
                          <p className="text-xs text-muted-foreground">ขั้นต่ำ: {formatNum(item.minStock)}</p>
                        )}
                      </td>
                      <td className="p-3 text-right">{formatPrice(item.currentStock * item.costPrice)}</td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>ชื่อสินค้า *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ชื่อสินค้า" />
              </div>
              <div>
                <Label>SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="รหัสสินค้า" />
              </div>
              <div>
                <Label>Barcode</Label>
                <Input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} placeholder="บาร์โค้ด" />
              </div>
              <div>
                <Label>หมวดหมู่</Label>
                <Select value={form.categoryId || "none"} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกหมวดหมู่" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุ</SelectItem>
                    {categories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>หน่วย</Label>
                <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="ชิ้น, กล่อง, ขวด" />
              </div>
              <div>
                <Label>ราคาต้นทุน</Label>
                <Input type="number" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} placeholder="0.00" />
              </div>
              <div>
                <Label>ราคาขาย</Label>
                <Input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} placeholder="0.00" />
              </div>
              {!editing && (
                <div>
                  <Label>จำนวนเริ่มต้น</Label>
                  <Input type="number" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: e.target.value })} placeholder="0" />
                </div>
              )}
              <div>
                <Label>สต็อกขั้นต่ำ</Label>
                <Input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: e.target.value })} placeholder="0" />
              </div>
              <div>
                <Label>สต็อกสูงสุด</Label>
                <Input type="number" value={form.maxStock} onChange={(e) => setForm({ ...form, maxStock: e.target.value })} placeholder="0" />
              </div>
              <div className="col-span-2">
                <Label>ตำแหน่งจัดเก็บ</Label>
                <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="ชั้น A, ห้อง 2" />
              </div>
              <div className="col-span-2">
                <Label>รายละเอียด</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "เพิ่มสินค้า"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function PackageXIcon() {
  return <Package className="h-4 w-4 text-red-500" />
}
