"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { spaServiceApi, type SpaService } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function SpaServicesPage() {
  const { selectedBranchId } = useSpaBranch()
  const [services, setServices] = React.useState<SpaService[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<SpaService | null>(null)
  const [deletingItem, setDeletingItem] = React.useState<SpaService | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", description: "", category: "", price: 0, durationMinutes: 60, isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await spaServiceApi.list(selectedBranchId || undefined)
    if (res.data) setServices(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedBranchId])

  const filtered = React.useMemo(() => {
    return services.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category?.toLowerCase().includes(search.toLowerCase())
    )
  }, [services, search])

  const openCreateDialog = () => {
    setEditingItem(null)
    setFormData({ name: "", description: "", category: "", price: 0, durationMinutes: 60, isActive: true })
    setIsDialogOpen(true)
  }

  const openEditDialog = (s: SpaService) => {
    setEditingItem(s)
    setFormData({ name: s.name, description: s.description, category: s.category, price: s.price, durationMinutes: s.durationMinutes, isActive: s.isActive })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อบริการ"); return }
    setIsSaving(true)
    const payload = { ...formData, branchId: selectedBranchId || undefined }
    if (editingItem) {
      const res = await spaServiceApi.update(editingItem.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    } else {
      const res = await spaServiceApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มบริการสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingItem) return
    setIsSaving(true)
    const res = await spaServiceApi.delete(deletingItem.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>บริการสปา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">บริการสปา</h1>
            <p className="text-muted-foreground">จัดการบริการนวด / สปา / คอร์สต่างๆ</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มบริการ</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="ค้นหาบริการ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อบริการ</TableHead>
                <TableHead>หมวดหมู่</TableHead>
                <TableHead>ราคา</TableHead>
                <TableHead>ระยะเวลา</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบข้อมูลบริการ
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{s.category ? <Badge variant="outline">{s.category}</Badge> : "-"}</TableCell>
                    <TableCell>{s.price.toLocaleString()} บาท</TableCell>
                    <TableCell>{s.durationMinutes} นาที</TableCell>
                    <TableCell>
                      <Badge variant={s.isActive ? "default" : "secondary"}>{s.isActive ? "ใช้งาน" : "ปิดใช้งาน"}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(s)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingItem(s); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingItem ? "แก้ไขบริการ" : "เพิ่มบริการใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลบริการสปา</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อบริการ *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="เช่น นวดไทย 60 นาที" />
            </div>
            <div className="space-y-2">
              <Label>คำอธิบาย</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="รายละเอียดบริการ" rows={3} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>หมวดหมู่</Label>
                <Input value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} placeholder="นวดไทย" />
              </div>
              <div className="space-y-2">
                <Label>ราคา (บาท)</Label>
                <Input type="number" value={formData.price} onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })} />
              </div>
              <div className="space-y-2">
                <Label>ระยะเวลา (นาที)</Label>
                <Input type="number" value={formData.durationMinutes} onChange={(e) => setFormData({ ...formData, durationMinutes: Number(e.target.value) })} />
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>เปิดใช้งาน</Label>
                <p className="text-sm text-muted-foreground">แสดงในรายการเลือกจองคิว</p>
              </div>
              <Switch checked={formData.isActive} onCheckedChange={(c) => setFormData({ ...formData, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingItem ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบบริการ</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingItem?.name}&quot; หรือไม่?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>{isSaving ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
