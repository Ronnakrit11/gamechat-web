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
import { spaBranchApi, type SpaBranch } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function SpaBranchesPage() {
  const { refresh: refreshContext } = useSpaBranch()
  const [branches, setBranches] = React.useState<SpaBranch[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingBranch, setEditingBranch] = React.useState<SpaBranch | null>(null)
  const [deletingBranch, setDeletingBranch] = React.useState<SpaBranch | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", address: "", phone: "", logoUrl: "", isActive: true,
  })

  const fetchBranches = async () => {
    setIsLoading(true)
    const res = await spaBranchApi.list()
    const list = Array.isArray(res.data) ? res.data : (res.data as any)?.data || []
    setBranches(list)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchBranches() }, [])

  const filtered = branches.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase()) ||
    b.address.toLowerCase().includes(search.toLowerCase()) ||
    b.phone.includes(search)
  )

  const openCreate = () => {
    setEditingBranch(null)
    setFormData({ name: "", address: "", phone: "", logoUrl: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEdit = (b: SpaBranch) => {
    setEditingBranch(b)
    setFormData({
      name: b.name, address: b.address, phone: b.phone, logoUrl: b.logoUrl, isActive: b.isActive,
    })
    setIsDialogOpen(true)
  }

  const openDelete = (b: SpaBranch) => {
    setDeletingBranch(b)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error("กรุณาใส่ชื่อสาขา")
      return
    }
    setIsSaving(true)
    try {
      if (editingBranch) {
        const res = await spaBranchApi.update(editingBranch.id, formData)
        if (res.error) throw new Error(res.error)
        toast.success("แก้ไขสาขาเรียบร้อย")
      } else {
        const res = await spaBranchApi.create(formData)
        if (res.error) throw new Error(res.error)
        toast.success("เพิ่มสาขาเรียบร้อย")
      }
      setIsDialogOpen(false)
      fetchBranches()
      refreshContext()
    } catch (e: any) {
      toast.error(`บันทึกไม่สำเร็จ: ${e.message}`)
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingBranch) return
    try {
      const res = await spaBranchApi.delete(deletingBranch.id)
      if (res.error) throw new Error(res.error)
      toast.success("ลบสาขาเรียบร้อย")
      setIsDeleteDialogOpen(false)
      fetchBranches()
      refreshContext()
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
            <BreadcrumbItem><BreadcrumbPage>สาขาสปา</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">สาขาสปา</h2>
            <p className="text-muted-foreground">จัดการสาขาสปา/นวดทั้งหมด</p>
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
              ) : filtered.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.name}</TableCell>
                  <TableCell className="text-muted-foreground">{b.address || "-"}</TableCell>
                  <TableCell className="text-muted-foreground">{b.phone || "-"}</TableCell>
                  <TableCell>
                    <Badge variant={b.isActive ? "default" : "secondary"}>{b.isActive ? "เปิดใช้งาน" : "ปิดใช้งาน"}</Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(b)}><Pencil className="mr-2 h-4 w-4" /> แก้ไข</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => openDelete(b)} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> ลบ</DropdownMenuItem>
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
            <DialogTitle>{editingBranch ? "แก้ไขสาขา" : "เพิ่มสาขาใหม่"}</DialogTitle>
            <DialogDescription>{editingBranch ? "แก้ไขข้อมูลสาขาสปา" : "กรอกข้อมูลเพื่อเพิ่มสาขาสปา"}</DialogDescription>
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
            <DialogDescription>คุณต้องการลบสาขา &quot;{deletingBranch?.name}&quot; ใช่หรือไม่? การลบจะไม่สามารถกู้คืนได้</DialogDescription>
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
