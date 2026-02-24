"use client"

import * as React from "react"
import { Plus, Pencil, Trash2 } from "lucide-react"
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
import { showroomApi, type Showroom } from "@/lib/api"

export default function ShowroomsPage() {
  const [list, setList] = React.useState<Showroom[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<Showroom | null>(null)
  const [form, setForm] = React.useState({ name: "", address: "", phone: "" })

  const fetchData = async () => { setIsLoading(true); const r = await showroomApi.list(); if (r.data) setList(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm({ name: "", address: "", phone: "" }); setShowDialog(true) }
  const handleEdit = (s: Showroom) => { setEditing(s); setForm({ name: s.name, address: s.address, phone: s.phone }); setShowDialog(true) }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อ"); return }
    if (editing) {
      await showroomApi.update(editing.id, form); toast.success("แก้ไขสำเร็จ")
    } else {
      await showroomApi.create(form); toast.success("สร้างสำเร็จ")
    }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async (id: string) => { if (!confirm("ต้องการลบ?")) return; await showroomApi.delete(id); toast.success("ลบสำเร็จ"); fetchData() }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>โชว์รูม</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">โชว์รูม / สาขา</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มโชว์รูม</Button>
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : list.length === 0 ? <div className="text-center py-12 text-muted-foreground">ยังไม่มีโชว์รูม</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className="text-left p-3">ชื่อ</th><th className="text-left p-3">ที่อยู่</th><th className="text-left p-3">เบอร์</th><th className="text-center p-3">สถานะ</th><th className="text-right p-3">จัดการ</th></tr></thead>
              <tbody>
                {list.map(s => (
                  <tr key={s.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-medium">{s.name}</td>
                    <td className="p-3 text-muted-foreground">{s.address || "-"}</td>
                    <td className="p-3">{s.phone || "-"}</td>
                    <td className="p-3 text-center"><Badge variant={s.isActive ? "default" : "secondary"}>{s.isActive ? "เปิด" : "ปิด"}</Badge></td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(s)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(s.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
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
          <DialogHeader><DialogTitle>{editing ? "แก้ไขโชว์รูม" : "เพิ่มโชว์รูม"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>ชื่อ *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>ที่อยู่</Label><Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} /></div>
            <div><Label>เบอร์โทร</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "สร้าง"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
