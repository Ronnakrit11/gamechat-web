"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Pill, AlertTriangle, Package } from "lucide-react"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { medicationApi, type Medication } from "@/lib/api"

export default function MedicationsPage() {
  const [medications, setMedications] = React.useState<Medication[]>([])
  const [lowStock, setLowStock] = React.useState<Medication[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isStockDialogOpen, setIsStockDialogOpen] = React.useState(false)
  const [editingMed, setEditingMed] = React.useState<Medication | null>(null)
  const [deletingMed, setDeletingMed] = React.useState<Medication | null>(null)
  const [stockMed, setStockMed] = React.useState<Medication | null>(null)
  const [stockDelta, setStockDelta] = React.useState(0)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "", genericName: "", unit: "", price: 0, stock: 0, minStock: 10, description: "", isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [medRes, lowRes] = await Promise.all([medicationApi.list(), medicationApi.listLowStock()])
    if (medRes.data) setMedications(medRes.data)
    if (lowRes.data) setLowStock(lowRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const filtered = React.useMemo(() => {
    return medications.filter((m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.genericName?.toLowerCase().includes(search.toLowerCase())
    )
  }, [medications, search])

  const openCreateDialog = () => {
    setEditingMed(null)
    setFormData({ name: "", genericName: "", unit: "เม็ด", price: 0, stock: 0, minStock: 10, description: "", isActive: true })
    setIsDialogOpen(true)
  }

  const openEditDialog = (m: Medication) => {
    setEditingMed(m)
    setFormData({ name: m.name, genericName: m.genericName, unit: m.unit, price: m.price, stock: m.stock, minStock: m.minStock, description: m.description, isActive: m.isActive })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) { toast.error("กรุณากรอกชื่อยา"); return }
    setIsSaving(true)
    if (editingMed) {
      const res = await medicationApi.update(editingMed.id, formData)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขยาสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    } else {
      const res = await medicationApi.create(formData)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มยาสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingMed) return
    setIsSaving(true)
    const res = await medicationApi.delete(deletingMed.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบยาสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  const handleAdjustStock = async () => {
    if (!stockMed || stockDelta === 0) return
    setIsSaving(true)
    const res = await medicationApi.adjustStock(stockMed.id, stockDelta)
    if (res.error) toast.error("ปรับสต็อกไม่สำเร็จ: " + res.error)
    else { toast.success("ปรับสต็อกสำเร็จ"); fetchData(); setIsStockDialogOpen(false) }
    setIsSaving(false)
  }

  const formatPrice = (price: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(price)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>คลังยา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Low Stock Alert */}
        {lowStock.length > 0 && (
          <Card className="border-orange-200 bg-orange-50 dark:bg-orange-950/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2 text-orange-600">
                <AlertTriangle className="h-4 w-4" />ยาใกล้หมด ({lowStock.length} รายการ)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {lowStock.map((m) => (
                  <Badge key={m.id} variant="outline" className="text-orange-600 border-orange-300">
                    {m.name}: เหลือ {m.stock} {m.unit}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">คลังยา</h1>
            <p className="text-muted-foreground">จัดการยาและเวชภัณฑ์</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มยา</Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="ค้นหายา..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อยา</TableHead>
                <TableHead>ชื่อสามัญ</TableHead>
                <TableHead className="text-right">ราคา</TableHead>
                <TableHead className="text-right">สต็อก</TableHead>
                <TableHead>หน่วย</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบยา
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell className="text-muted-foreground">{m.genericName || "-"}</TableCell>
                    <TableCell className="text-right">{formatPrice(m.price)}</TableCell>
                    <TableCell className="text-right">
                      <span className={m.stock <= m.minStock ? "text-orange-600 font-medium" : ""}>
                        {m.stock}
                      </span>
                      {m.stock <= m.minStock && <AlertTriangle className="h-3 w-3 inline ml-1 text-orange-500" />}
                    </TableCell>
                    <TableCell>{m.unit || "-"}</TableCell>
                    <TableCell><Badge variant={m.isActive ? "default" : "secondary"}>{m.isActive ? "ใช้งาน" : "ปิด"}</Badge></TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => { setStockMed(m); setStockDelta(0); setIsStockDialogOpen(true) }}>
                            <Package className="h-4 w-4 mr-2" />ปรับสต็อก
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(m)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => { setDeletingMed(m); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingMed ? "แก้ไขยา" : "เพิ่มยาใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลยา</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อยา *</Label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="ชื่อการค้า" />
            </div>
            <div className="space-y-2">
              <Label>ชื่อสามัญ</Label>
              <Input value={formData.genericName} onChange={(e) => setFormData({ ...formData, genericName: e.target.value })} placeholder="Generic name" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>ราคา (บาท)</Label>
                <Input type="number" min="0" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>สต็อก</Label>
                <Input type="number" min="0" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>สต็อกขั้นต่ำ</Label>
                <Input type="number" min="0" value={formData.minStock} onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>หน่วย</Label>
              <Input value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} placeholder="เช่น เม็ด, ขวด, หลอด" />
            </div>
            <div className="space-y-2">
              <Label>รายละเอียด</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={2} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <Label>เปิดใช้งาน</Label>
              <Switch checked={formData.isActive} onCheckedChange={(c) => setFormData({ ...formData, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingMed ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adjust Stock Dialog */}
      <Dialog open={isStockDialogOpen} onOpenChange={setIsStockDialogOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>ปรับสต็อก: {stockMed?.name}</DialogTitle>
            <DialogDescription>สต็อกปัจจุบัน: {stockMed?.stock} {stockMed?.unit}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>จำนวนที่ปรับ (+ เพิ่ม / - ลด)</Label>
              <Input type="number" value={stockDelta} onChange={(e) => setStockDelta(parseInt(e.target.value) || 0)} />
            </div>
            {stockMed && <p className="text-sm text-muted-foreground">สต็อกหลังปรับ: {stockMed.stock + stockDelta} {stockMed.unit}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStockDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleAdjustStock} disabled={isSaving || stockDelta === 0}>{isSaving ? "กำลังปรับ..." : "ปรับสต็อก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบยา</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingMed?.name}&quot; หรือไม่?</DialogDescription>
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
