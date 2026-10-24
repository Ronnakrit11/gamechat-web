"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Briefcase, Clock } from "lucide-react"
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
import { clinicServiceApi, clinicBookingApi, type ClinicService, type BookingItem } from "@/lib/api"
import { BookingSlotFields, emptySlotFields, saveSlotFields, slotFieldsFromItem, type SlotFieldsValue } from "@/components/booking-slot-fields"

export default function ClinicServicesPage() {
  const [services, setServices] = React.useState<ClinicService[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingService, setEditingService] = React.useState<ClinicService | null>(null)
  const [deletingService, setDeletingService] = React.useState<ClinicService | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [bookingItems, setBookingItems] = React.useState<Record<string, BookingItem>>({})
  const [slotFields, setSlotFields] = React.useState<SlotFieldsValue>(emptySlotFields)

  const [formData, setFormData] = React.useState({
    name: "", description: "", category: "", price: 0, durationMinutes: 30, isActive: true,
  })

  const fetchServices = async () => {
    setIsLoading(true)
    const res = await clinicServiceApi.list()
    if (res.data) setServices(res.data)
    const items = await clinicBookingApi.listItems()
    if (items.data) setBookingItems(Object.fromEntries(items.data.filter((i) => i.type === "service").map((i) => [i.id, i])))
    setIsLoading(false)
  }

  React.useEffect(() => { fetchServices() }, [])

  const filtered = React.useMemo(() => {
    return services.filter((s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.category?.toLowerCase().includes(search.toLowerCase())
    )
  }, [services, search])

  const openCreateDialog = () => {
    setEditingService(null)
    setFormData({ name: "", description: "", category: "", price: 0, durationMinutes: 30, isActive: true })
    setSlotFields(emptySlotFields)
    setIsDialogOpen(true)
  }

  const openEditDialog = (s: ClinicService) => {
    setEditingService(s)
    setFormData({ name: s.name, description: s.description, category: s.category, price: s.price, durationMinutes: s.durationMinutes, isActive: s.isActive })
    setSlotFields(slotFieldsFromItem(bookingItems[s.id]))
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อบริการ"); return }
    setIsSaving(true)
    if (editingService) {
      const res = await clinicServiceApi.update(editingService.id, formData)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else {
        const cfg = await saveSlotFields("service", editingService.id, slotFields)
        if (cfg.error) toast.error("บันทึกค่าคิว/มัดจำไม่สำเร็จ: " + cfg.error)
        else toast.success("แก้ไขบริการสำเร็จ")
        fetchServices(); setIsDialogOpen(false)
      }
    } else {
      const res = await clinicServiceApi.create(formData)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else {
        if (res.data?.id) {
          const cfg = await saveSlotFields("service", res.data.id, slotFields)
          if (cfg.error) toast.error("บันทึกค่าคิว/มัดจำไม่สำเร็จ: " + cfg.error)
          else toast.success("เพิ่มบริการสำเร็จ")
        } else toast.success("เพิ่มบริการสำเร็จ")
        fetchServices(); setIsDialogOpen(false)
      }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingService) return
    setIsSaving(true)
    const res = await clinicServiceApi.delete(deletingService.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบบริการสำเร็จ"); fetchServices(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  const formatPrice = (price: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(price)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>บริการ/หัตถการ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">บริการ/หัตถการ</h1>
            <p className="text-muted-foreground">จัดการบริการและหัตถการของคลินิก</p>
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
                <TableHead className="text-right">ราคา</TableHead>
                <TableHead>ระยะเวลา</TableHead>
                <TableHead>คิว/slot</TableHead>
                <TableHead className="text-right">มัดจำ</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={8} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    <Briefcase className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบบริการ
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell>{s.category || "-"}</TableCell>
                    <TableCell className="text-right">{formatPrice(s.price)}</TableCell>
                    <TableCell><span className="flex items-center gap-1"><Clock className="h-3 w-3" />{s.durationMinutes} นาที</span></TableCell>
                    <TableCell>{bookingItems[s.id]?.slotCapacity ?? 1}</TableCell>
                    <TableCell className="text-right">{bookingItems[s.id]?.depositAmount ? formatPrice(bookingItems[s.id].depositAmount) : "-"}</TableCell>
                    <TableCell><Badge variant={s.isActive ? "default" : "secondary"}>{s.isActive ? "ใช้งาน" : "ปิดใช้งาน"}</Badge></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(s)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingService(s); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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
            <DialogTitle>{editingService ? "แก้ไขบริการ" : "เพิ่มบริการใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลบริการ/หัตถการ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อบริการ *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="เช่น ตรวจสุขภาพ, เลเซอร์" />
            </div>
            <div className="space-y-2">
              <Label>รายละเอียด</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>หมวดหมู่</Label>
              <Input value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} placeholder="เช่น ตรวจทั่วไป, ผิวหนัง, ทันตกรรม" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ราคา (บาท)</Label>
                <Input type="number" min="0" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>ระยะเวลา (นาที)</Label>
                <Input type="number" min="5" step="5" value={formData.durationMinutes} onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) || 30 })} />
              </div>
            </div>
            <BookingSlotFields type="service" value={slotFields} onChange={setSlotFields} />
            <Separator />
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>เปิดใช้งาน</Label>
                <p className="text-sm text-muted-foreground">แสดงบริการนี้ในรายการเลือก</p>
              </div>
              <Switch checked={formData.isActive} onCheckedChange={(c) => setFormData({ ...formData, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingService ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบบริการ</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingService?.name}&quot; หรือไม่?</DialogDescription>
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
