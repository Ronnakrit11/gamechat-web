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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { spaRoomApi, type SpaRoom } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function SpaRoomsPage() {
  const { selectedBranchId } = useSpaBranch()
  const [rooms, setRooms] = React.useState<SpaRoom[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<SpaRoom | null>(null)
  const [deletingItem, setDeletingItem] = React.useState<SpaRoom | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", roomType: "single", capacity: 1, status: "available", notes: "", isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = await spaRoomApi.list(selectedBranchId || undefined)
    if (res.data) setRooms(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedBranchId])

  const filtered = React.useMemo(() => {
    return rooms.filter((r) => r.name.toLowerCase().includes(search.toLowerCase()))
  }, [rooms, search])

  const openCreateDialog = () => {
    setEditingItem(null)
    setFormData({ name: "", roomType: "single", capacity: 1, status: "available", notes: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEditDialog = (r: SpaRoom) => {
    setEditingItem(r)
    setFormData({ name: r.name, roomType: r.roomType, capacity: r.capacity, status: r.status, notes: r.notes, isActive: r.isActive })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อห้อง"); return }
    setIsSaving(true)
    const payload = { ...formData, branchId: selectedBranchId || undefined }
    if (editingItem) {
      const res = await spaRoomApi.update(editingItem.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    } else {
      const res = await spaRoomApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มห้องสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingItem) return
    setIsSaving(true)
    const res = await spaRoomApi.delete(deletingItem.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  const roomTypeLabel: Record<string, string> = { single: "เดี่ยว", couple: "คู่", vip: "VIP" }
  const statusLabel: Record<string, string> = { available: "ว่าง", occupied: "ใช้งาน", maintenance: "ปิดซ่อม" }
  const statusVariant = (s: string) => s === "available" ? "default" as const : s === "occupied" ? "secondary" as const : "destructive" as const

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ห้องนวด</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ห้องนวด</h1>
            <p className="text-muted-foreground">จัดการห้อง / เตียงนวด</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มห้อง</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="ค้นหาห้อง..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อห้อง</TableHead>
                <TableHead>ประเภท</TableHead>
                <TableHead>จำนวนเตียง</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead>เปิดใช้งาน</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <DoorOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบข้อมูลห้อง
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{roomTypeLabel[r.roomType] || r.roomType}</TableCell>
                    <TableCell>{r.capacity}</TableCell>
                    <TableCell><Badge variant={statusVariant(r.status)}>{statusLabel[r.status] || r.status}</Badge></TableCell>
                    <TableCell><Badge variant={r.isActive ? "default" : "secondary"}>{r.isActive ? "ใช้งาน" : "ปิด"}</Badge></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(r)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingItem(r); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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
            <DialogTitle>{editingItem ? "แก้ไขห้อง" : "เพิ่มห้องใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลห้องนวด</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อห้อง *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="เช่น ห้อง 1, VIP Room" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>ประเภท</Label>
                <Select value={formData.roomType} onValueChange={(v) => setFormData({ ...formData, roomType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">เดี่ยว</SelectItem>
                    <SelectItem value="couple">คู่</SelectItem>
                    <SelectItem value="vip">VIP</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>จำนวนเตียง</Label>
                <Input type="number" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })} min={1} />
              </div>
              <div className="space-y-2">
                <Label>สถานะ</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">ว่าง</SelectItem>
                    <SelectItem value="occupied">ใช้งาน</SelectItem>
                    <SelectItem value="maintenance">ปิดซ่อม</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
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
            <DialogTitle>ลบห้อง</DialogTitle>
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
