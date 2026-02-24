"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, DoorOpen } from "lucide-react"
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
import { examinationRoomApi, type ExaminationRoom } from "@/lib/api"

export default function ExaminationRoomsPage() {
  const [rooms, setRooms] = React.useState<ExaminationRoom[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingRoom, setEditingRoom] = React.useState<ExaminationRoom | null>(null)
  const [deletingRoom, setDeletingRoom] = React.useState<ExaminationRoom | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", description: "", floor: "", isActive: true,
  })

  const fetchRooms = async () => {
    setIsLoading(true)
    const res = await examinationRoomApi.list()
    if (res.data) setRooms(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchRooms() }, [])

  const filtered = React.useMemo(() => {
    return rooms.filter((r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.floor?.toLowerCase().includes(search.toLowerCase())
    )
  }, [rooms, search])

  const openCreateDialog = () => {
    setEditingRoom(null)
    setFormData({ name: "", description: "", floor: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEditDialog = (r: ExaminationRoom) => {
    setEditingRoom(r)
    setFormData({ name: r.name, description: r.description, floor: r.floor, isActive: r.isActive })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อห้องตรวจ"); return }
    setIsSaving(true)
    if (editingRoom) {
      const res = await examinationRoomApi.update(editingRoom.id, formData)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขห้องตรวจสำเร็จ"); fetchRooms(); setIsDialogOpen(false) }
    } else {
      const res = await examinationRoomApi.create(formData)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มห้องตรวจสำเร็จ"); fetchRooms(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingRoom) return
    setIsSaving(true)
    const res = await examinationRoomApi.delete(deletingRoom.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบห้องตรวจสำเร็จ"); fetchRooms(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ห้องตรวจ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ห้องตรวจ</h1>
            <p className="text-muted-foreground">จัดการห้องตรวจของคลินิก</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มห้องตรวจ</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="ค้นหาห้องตรวจ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อห้องตรวจ</TableHead>
                <TableHead>ชั้น/อาคาร</TableHead>
                <TableHead>รายละเอียด</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    <DoorOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบห้องตรวจ
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.floor || "-"}</TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate">{r.description || "-"}</TableCell>
                    <TableCell>
                      <Badge variant={r.isActive ? "default" : "secondary"}>{r.isActive ? "ใช้งาน" : "ปิดใช้งาน"}</Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(r)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingRoom(r); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editingRoom ? "แก้ไขห้องตรวจ" : "เพิ่มห้องตรวจใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลห้องตรวจ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อห้องตรวจ *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="เช่น ห้องตรวจ 1, ห้องตรวจทั่วไป" />
            </div>
            <div className="space-y-2">
              <Label>ชั้น/อาคาร</Label>
              <Input value={formData.floor} onChange={(e) => setFormData({ ...formData, floor: e.target.value })} placeholder="เช่น ชั้น 1, อาคาร A" />
            </div>
            <div className="space-y-2">
              <Label>รายละเอียด</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} placeholder="รายละเอียดเพิ่มเติม..." />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>เปิดใช้งาน</Label>
                <p className="text-sm text-muted-foreground">แสดงห้องตรวจนี้ในรายการเลือก</p>
              </div>
              <Switch checked={formData.isActive} onCheckedChange={(c) => setFormData({ ...formData, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingRoom ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบห้องตรวจ</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingRoom?.name}&quot; หรือไม่?</DialogDescription>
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
