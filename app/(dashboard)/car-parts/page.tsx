"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { carPartApi, type CarPart } from "@/lib/api"

export default function CarPartsPage() {
  const [parts, setParts] = React.useState<CarPart[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CarPart | null>(null)
  const emptyForm = { sku: "", name: "", category: "", description: "", costPrice: "", sellingPrice: "", currentStock: "", minStock: "", unit: "ชิ้น" }
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => { setIsLoading(true); const r = await carPartApi.list(); if (r.data) setParts(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (p: CarPart) => {
    setEditing(p)
    setForm({ sku: p.sku, name: p.name, category: p.category, description: p.description, costPrice: p.costPrice.toString(), sellingPrice: p.sellingPrice.toString(), currentStock: p.currentStock.toString(), minStock: p.minStock.toString(), unit: p.unit })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อ"); return }
    const data = { ...form, costPrice: parseFloat(form.costPrice) || 0, sellingPrice: parseFloat(form.sellingPrice) || 0, currentStock: parseFloat(form.currentStock) || 0, minStock: parseFloat(form.minStock) || 0 }
    if (editing) { await carPartApi.update(editing.id, data); toast.success("แก้ไขสำเร็จ") }
    else { await carPartApi.create(data); toast.success("เพิ่มสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async (id: string) => { if (!confirm("ต้องการลบ?")) return; await carPartApi.delete(id); toast.success("ลบสำเร็จ"); fetchData() }
  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>อะไหล่/อุปกรณ์</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">อะไหล่ / อุปกรณ์</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มอะไหล่</Button>
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : parts.length === 0 ? <div className="text-center py-12 text-muted-foreground">ยังไม่มีอะไหล่</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className="text-left p-3">SKU</th><th className="text-left p-3">ชื่อ</th><th className="text-left p-3">หมวด</th><th className="text-right p-3">ราคาทุน</th><th className="text-right p-3">ราคาขาย</th><th className="text-right p-3">สต็อก</th><th className="text-right p-3">Min</th><th className="text-right p-3">จัดการ</th></tr></thead>
              <tbody>
                {parts.map(p => {
                  const lowStock = p.currentStock <= p.minStock
                  return (
                    <tr key={p.id} className={`border-t hover:bg-muted/30 ${lowStock ? "bg-red-50" : ""}`}>
                      <td className="p-3 font-mono text-xs">{p.sku || "-"}</td>
                      <td className="p-3 font-medium">{p.name}{lowStock && <AlertTriangle className="h-4 w-4 text-red-500 inline ml-1" />}</td>
                      <td className="p-3 text-muted-foreground">{p.category || "-"}</td>
                      <td className="p-3 text-right">{formatPrice(p.costPrice)}</td>
                      <td className="p-3 text-right font-semibold">{formatPrice(p.sellingPrice)}</td>
                      <td className="p-3 text-right"><span className={lowStock ? "text-red-600 font-bold" : ""}>{formatNum(p.currentStock)}</span> {p.unit}</td>
                      <td className="p-3 text-right text-muted-foreground">{formatNum(p.minStock)}</td>
                      <td className="p-3 text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(p)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "แก้ไขอะไหล่" : "เพิ่มอะไหล่"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>SKU</Label><Input value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} /></div>
            <div><Label>ชื่อ *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>หมวดหมู่</Label><Input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} /></div>
            <div><Label>หน่วย</Label><Input value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} /></div>
            <div><Label>ราคาทุน</Label><Input type="number" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} /></div>
            <div><Label>ราคาขาย</Label><Input type="number" value={form.sellingPrice} onChange={e => setForm({ ...form, sellingPrice: e.target.value })} /></div>
            <div><Label>สต็อกปัจจุบัน</Label><Input type="number" value={form.currentStock} onChange={e => setForm({ ...form, currentStock: e.target.value })} /></div>
            <div><Label>สต็อกขั้นต่ำ</Label><Input type="number" value={form.minStock} onChange={e => setForm({ ...form, minStock: e.target.value })} /></div>
            <div className="col-span-2"><Label>รายละเอียด</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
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
