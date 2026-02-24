"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Building2 } from "lucide-react"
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
import { clinicApi, type Clinic } from "@/lib/api"

export default function ClinicsPage() {
  const [clinics, setClinics] = React.useState<Clinic[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingClinic, setEditingClinic] = React.useState<Clinic | null>(null)
  const [deletingClinic, setDeletingClinic] = React.useState<Clinic | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", address: "", phone: "", logoUrl: "", isActive: true,
  })

  const fetchClinics = async () => {
    setIsLoading(true)
    const res = await clinicApi.list()
    const list = Array.isArray(res.data) ? res.data : (res.data as any)?.data || []
    setClinics(list)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchClinics() }, [])

  const filtered = clinics.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.address.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search)
  )

  const openCreate = () => {
    setEditingClinic(null)
    setFormData({ name: "", address: "", phone: "", logoUrl: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEdit = (c: Clinic) => {
    setEditingClinic(c)
    setFormData({
      name: c.name, address: c.address, phone: c.phone, logoUrl: c.logoUrl, isActive: c.isActive,
    })
    setIsDialogOpen(true)
  }

  const openDelete = (c: Clinic) => {
    setDeletingClinic(c)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("กรุณาใส่ชื่อสาขา")
      return
    }
    setIsSaving(true)
    try {
      if (editingClinic) {
        const res = await clinicApi.update(editingClinic.id, formData)
        if (res.error) throw new Error(res.error)
        toast.success("แก้ไขสาขาเรียบร้อย")
      } else {
        const res = await clinicApi.create(formData)
        if (res.error) throw new Error(res.error)
        toast.success("เพิ่มสาขาเรียบร้อย")
      }
      setIsDialogOpen(false)
      fetchClinics()
    } catch (e: any) {
      toast.error(`เพิ่มไม่สำเร็จ: ${e.message}`)
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingClinic) return
    try {
      const res = await clinicApi.delete(deletingClinic.id)
      if (res.error) throw new Error(res.error)
      toast.success("ลบสาขาเรียบร้อย")
      setIsDeleteDialogOpen(false)
      fetchClinics()
    } catch (e: any) {
      toast.error(`ลบไม่สำเร็จ: ${e.message}`)
    }
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>สาขาคลินิก</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">สาขาคลินิก</h2>
            <p className="text-muted-foreground">จัดการสาขาคลินิกทั้งหมด</p>
          </div>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> เพิ่มสาขา</Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="ค้นหาสาขา..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
          </div>
          <Badge variant="secondary">{filtered.length} สาขา</Badge>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อสาขา</TableHead>
                <TableHead>ที่อยู่</TableHead>
                <TableHead>เบอร์โทร</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  <Building2 className="mx-auto h-12 w-12 mb-2 opacity-20" />ยังไม่มีสาขา
                </TableCell></TableRow>
              ) : filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground">{c.address || "-"}</TableCell>
                  <TableCell className="text-muted-foreground">{c.phone || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? "default" : "secondary"}>{c.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(c)}><Pencil className="mr-2 h-4 w-4" /> แก้ไข</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openDelete(c)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> ลบ</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingClinic ? "แก้ไขสาขา" : "เพิ่มสาขาใหม่"}</DialogTitle>
            <DialogDescription>{editingClinic ? "แก้ไขข้อมูลสาขาคลินิก" : "กรอกข้อมูลเพื่อเพิ่มสาขาคลินิก"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อสาขา *</Label>
              <Input placeholder="เช่น สาขาสยาม" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>ที่อยู่</Label>
              <Textarea placeholder="ที่อยู่สาขา" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>เบอร์โทร</Label>
              <Input placeholder="เบอร์โทรศัพท์" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
            </div>
            <div className="flex items-center justify-between">
              <Label>สถานะ</Label>
              <Switch checked={formData.isActive} onCheckedChange={(v) => setFormData({ ...formData, isActive: v })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ยืนยันการลบ</DialogTitle>
            <DialogDescription>คุณต้องการลบสาขา &quot;{deletingClinic?.name}&quot; ใช่หรือไม่? การลบจะไม่สามารถกู้คืนได้</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDelete}>ลบ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
