"use client"

import * as React from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { carCustomerApi, type CarCustomer } from "@/lib/api"

export default function CarCustomersPage() {
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CarCustomer | null>(null)
  const emptyForm = { firstName: "", lastName: "", phone: "", email: "", lineId: "", address: "", notes: "" }
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => { setIsLoading(true); const r = await carCustomerApi.list(); if (r.data) setCustomers(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (c: CarCustomer) => { setEditing(c); setForm({ firstName: c.firstName, lastName: c.lastName, phone: c.phone, email: c.email, lineId: c.lineId, address: c.address, notes: c.notes }); setShowDialog(true) }

  const handleSave = async () => {
    if (!form.firstName) { toast.error("กรุณากรอกชื่อ"); return }
    if (editing) { await carCustomerApi.update(editing.id, form); toast.success("แก้ไขสำเร็จ") }
    else { await carCustomerApi.create(form); toast.success("เพิ่มสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async (id: string) => { if (!confirm("ต้องการลบ?")) return; await carCustomerApi.delete(id); toast.success("ลบสำเร็จ"); fetchData() }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ลูกค้ารถ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">ลูกค้ารถ</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มลูกค้า</Button>
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : customers.length === 0 ? <div className="text-center py-12 text-muted-foreground">ยังไม่มีลูกค้า</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className="text-left p-3">ชื่อ</th><th className="text-left p-3">เบอร์โทร</th><th className="text-left p-3">อีเมล</th><th className="text-left p-3">LINE</th><th className="text-left p-3">หมายเหตุ</th><th className="text-right p-3">จัดการ</th></tr></thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{c.firstName} {c.lastName}</td>
                    <td className="p-3">{c.phone || "-"}</td>
                    <td className="p-3 text-muted-foreground">{c.email || "-"}</td>
                    <td className="p-3">{c.lineId || "-"}</td>
                    <td className="p-3 text-xs text-muted-foreground max-w-[200px] truncate">{c.notes || "-"}</td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "แก้ไขลูกค้า" : "เพิ่มลูกค้า"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>ชื่อ *</Label><Input value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} /></div>
            <div><Label>นามสกุล</Label><Input value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} /></div>
            <div><Label>เบอร์โทร</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>อีเมล</Label><Input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>LINE ID</Label><Input value={form.lineId} onChange={e => setForm({ ...form, lineId: e.target.value })} /></div>
            <div className="col-span-2"><Label>ที่อยู่</Label><Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} /></div>
            <div className="col-span-2"><Label>หมายเหตุ</Label><Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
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
