"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, UserCircle } from "lucide-react"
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
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { therapistApi, type Therapist } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function TherapistsPage() {
  const { selectedBranchId } = useSpaBranch()
  const [therapists, setTherapists] = React.useState<Therapist[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<Therapist | null>(null)
  const [deletingItem, setDeletingItem] = React.useState<Therapist | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", nickname: "", phone: "", email: "", specialties: "" as string, isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await therapistApi.list(selectedBranchId || undefined)
    if (res.data) setTherapists(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedBranchId])

  const filtered = React.useMemo(() => {
    return therapists.filter((t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.nickname?.toLowerCase().includes(search.toLowerCase()) ||
      t.specialties?.some(s => s.toLowerCase().includes(search.toLowerCase()))
    )
  }, [therapists, search])

  const openCreateDialog = () => {
    setEditingItem(null)
    setFormData({ name: "", nickname: "", phone: "", email: "", specialties: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEditDialog = (t: Therapist) => {
    setEditingItem(t)
    setFormData({ name: t.name, nickname: t.nickname, phone: t.phone, email: t.email, specialties: t.specialties?.join(", ") || "", isActive: t.isActive })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อ"); return }
    setIsSaving(true)
    const payload = {
      ...formData,
      branchId: selectedBranchId || undefined,
      specialties: formData.specialties ? formData.specialties.split(",").map(s => s.trim()).filter(Boolean) : [],
    }
    if (editingItem) {
      const res = await therapistApi.update(editingItem.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    } else {
      const res = await therapistApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มเทอราปิสต์สำเร็จ"); fetchData(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingItem) return
    setIsSaving(true)
    const res = await therapistApi.delete(deletingItem.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>เทอราปิสต์</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">เทอราปิสต์</h1>
            <p className="text-muted-foreground">จัดการพนักงานนวด / เทอราปิสต์</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มเทอราปิสต์</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="ค้นหา..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ</TableHead>
                <TableHead>ชื่อเล่น</TableHead>
                <TableHead>ความเชี่ยวชาญ</TableHead>
                <TableHead>เบอร์โทร</TableHead>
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
                    <UserCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบข้อมูล
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">{t.name}</TableCell>
                    <TableCell>{t.nickname || "-"}</TableCell>
                    <TableCell>
                      {t.specialties?.length > 0 ? t.specialties.map((s, i) => (
                        <Badge key={i} variant="outline" className="mr-1 mb-1">{s}</Badge>
                      )) : "-"}
                    </TableCell>
                    <TableCell>{t.phone || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={t.isActive ? "default" : "secondary"}>{t.isActive ? "ใช้งาน" : "ปิดใช้งาน"}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(t)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingItem(t); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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
            <DialogTitle>{editingItem ? "แก้ไขเทอราปิสต์" : "เพิ่มเทอราปิสต์ใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลพนักงาน</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อ *</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="ชื่อ-นามสกุล" />
              </div>
              <div className="space-y-2">
                <Label>ชื่อเล่น</Label>
                <Input value={formData.nickname} onChange={(e) => setFormData({ ...formData, nickname: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เบอร์โทร</Label>
                <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>อีเมล</Label>
                <Input value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ความเชี่ยวชาญ</Label>
              <Input value={formData.specialties} onChange={(e) => setFormData({ ...formData, specialties: e.target.value })} placeholder="นวดไทย, อโรมา, ฟุตสปา (คั่นด้วย ,)" />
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
            <DialogTitle>ลบเทอราปิสต์</DialogTitle>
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
