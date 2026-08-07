"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, FlaskRound, Leaf, Pill, Printer, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  ttmFormulaApi, ttmHerbApi, ttmPrescriptionApi, patientApi, companyInfoApi,
  type TTMFormula, type TTMFormulaItem, type TTMHerb,
  type TTMPrescription, type TTMPrescriptionItem, type Patient,
} from "@/lib/api"
import { generateTTMHerbLabelsPDF } from "@/lib/pdf-ttm-drug-label"

const formulaTypeLabel: Record<string, string> = {
  standard: "สูตรมาตรฐาน",
  clinic: "สูตรของคลินิก",
}

export default function TTMFormulasPage() {
  const [tab, setTab] = React.useState("formulas")

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>สูตรยาสมุนไพร (แพทย์แผนไทย)</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FlaskRound className="h-6 w-6 text-green-600" />
            สูตรยาสมุนไพร
          </h1>
          <p className="text-muted-foreground">จัดการสูตรยา คลังสมุนไพร และการจ่ายยาแผนไทย</p>
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="formulas">สูตรยา</TabsTrigger>
            <TabsTrigger value="herbs">คลังสมุนไพร</TabsTrigger>
            <TabsTrigger value="prescriptions">การจ่ายยา</TabsTrigger>
          </TabsList>

          <TabsContent value="formulas" className="mt-4">
            <FormulasTab />
          </TabsContent>
          <TabsContent value="herbs" className="mt-4">
            <HerbsTab />
          </TabsContent>
          <TabsContent value="prescriptions" className="mt-4">
            <PrescriptionsTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

// ==================== Formulas Tab ====================

function FormulasTab() {
  const [formulas, setFormulas] = React.useState<TTMFormula[]>([])
  const [herbs, setHerbs] = React.useState<TTMHerb[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<TTMFormula | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [form, setForm] = React.useState({
    name: "",
    formulaType: "standard",
    indication: "",
    usageInstruction: "",
    isActive: true,
  })
  const [items, setItems] = React.useState<TTMFormulaItem[]>([])

  const fetchData = async () => {
    setIsLoading(true)
    const [fRes, hRes] = await Promise.all([ttmFormulaApi.list(), ttmHerbApi.list()])
    if (fRes.data) setFormulas(fRes.data)
    if (hRes.data) setHerbs(hRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: "", formulaType: "standard", indication: "", usageInstruction: "", isActive: true })
    setItems([])
    setShowDialog(true)
  }

  const openEdit = (f: TTMFormula) => {
    setEditing(f)
    setForm({
      name: f.name,
      formulaType: f.formulaType,
      indication: f.indication,
      usageInstruction: f.usageInstruction,
      isActive: f.isActive,
    })
    setItems(f.items || [])
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณาใส่ชื่อสูตรยา"); return }
    setIsSaving(true)
    const payload = { ...form, items }
    const res = editing
      ? await ttmFormulaApi.update(editing.id, payload)
      : await ttmFormulaApi.create(payload)
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else {
      toast.success(editing ? "แก้ไขสำเร็จ" : "สร้างสูตรยาสำเร็จ")
      setShowDialog(false)
      fetchData()
    }
    setIsSaving(false)
  }

  const handleDelete = async (id: string) => {
    const res = await ttmFormulaApi.delete(id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData() }
  }

  const addItem = () => {
    setItems([...items, { id: "", formulaId: "", herbId: "", amount: 0, unit: "กรัม" }])
  }
  const updateItem = (idx: number, field: keyof TTMFormulaItem, value: string | number) => {
    const newItems = [...items]
    ;(newItems[idx] as any)[field] = value
    setItems(newItems)
  }
  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />เพิ่มสูตรยา</Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ชื่อสูตรยา</TableHead>
              <TableHead>ประเภท</TableHead>
              <TableHead>สรรพคุณ</TableHead>
              <TableHead>จำนวนสมุนไพร</TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
            ) : formulas.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">ไม่พบสูตรยา</TableCell></TableRow>
            ) : (
              formulas.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-medium">{f.name}</TableCell>
                  <TableCell><Badge variant="outline">{formulaTypeLabel[f.formulaType] || f.formulaType}</Badge></TableCell>
                  <TableCell className="max-w-[250px] truncate text-muted-foreground">{f.indication || "-"}</TableCell>
                  <TableCell>{f.items?.length || 0} ชนิด</TableCell>
                  <TableCell>{f.isActive ? <Badge>ใช้งาน</Badge> : <Badge variant="secondary">ปิดใช้งาน</Badge>}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(f)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(f.id)}><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขสูตรยา" : "เพิ่มสูตรยาสมุนไพร"}</DialogTitle>
            <DialogDescription>ระบุส่วนประกอบสมุนไพรและสรรพคุณ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อสูตรยา *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น ยาตำรับทศกัฬา" />
              </div>
              <div className="space-y-2">
                <Label>ประเภท</Label>
                <Select value={form.formulaType} onValueChange={(v) => setForm({ ...form, formulaType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="standard">สูตรมาตรฐาน</SelectItem>
                    <SelectItem value="clinic">สูตรของคลินิก</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>สรรพคุณ</Label>
              <Textarea value={form.indication} onChange={(e) => setForm({ ...form, indication: e.target.value })} rows={2} placeholder="เช่น แก้ไอ ขับเสมหะ" />
            </div>
            <div className="space-y-2">
              <Label>วิธีใช้</Label>
              <Textarea value={form.usageInstruction} onChange={(e) => setForm({ ...form, usageInstruction: e.target.value })} rows={2} placeholder="เช่น รับประทานครั้งละ 2 แคปซูล หลังอาหาร" />
            </div>

            <Separator />
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">ส่วนประกอบสมุนไพร</Label>
              <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-3 w-3 mr-1" />เพิ่มสมุนไพร</Button>
            </div>
            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-2">ยังไม่มีส่วนประกอบ</p>
            ) : (
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-end">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">สมุนไพร</Label>
                      <Select value={item.herbId} onValueChange={(v) => {
                        const herb = herbs.find((h) => h.id === v)
                        updateItem(idx, "herbId", v)
                        if (herb) updateItem(idx, "unit", herb.unit || "กรัม")
                      }}>
                        <SelectTrigger><SelectValue placeholder="เลือกสมุนไพร" /></SelectTrigger>
                        <SelectContent>
                          {herbs.map((h) => (
                            <SelectItem key={h.id} value={h.id}>{h.name}{h.thaiName ? ` (${h.thaiName})` : ""}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="w-[100px] space-y-1">
                      <Label className="text-xs text-muted-foreground">จำนวน</Label>
                      <Input type="number" value={item.amount} onChange={(e) => updateItem(idx, "amount", parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="w-[80px] space-y-1">
                      <Label className="text-xs text-muted-foreground">หน่วย</Label>
                      <Input value={item.unit} onChange={(e) => updateItem(idx, "unit", e.target.value)} />
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <Label>ใช้งานสูตรนี้</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== Herbs Tab ====================

function HerbsTab() {
  const [herbs, setHerbs] = React.useState<TTMHerb[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<TTMHerb | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [showLowStock, setShowLowStock] = React.useState(false)

  const [form, setForm] = React.useState({
    name: "", thaiName: "", properties: "", unit: "กรัม",
    stock: 0, minStock: 0, expiryDate: "", isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const res = showLowStock ? await ttmHerbApi.listLowStock() : await ttmHerbApi.list()
    if (res.data) setHerbs(res.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [showLowStock])

  const openCreate = () => {
    setEditing(null)
    setForm({ name: "", thaiName: "", properties: "", unit: "กรัม", stock: 0, minStock: 0, expiryDate: "", isActive: true })
    setShowDialog(true)
  }

  const openEdit = (h: TTMHerb) => {
    setEditing(h)
    setForm({
      name: h.name, thaiName: h.thaiName, properties: h.properties, unit: h.unit,
      stock: h.stock, minStock: h.minStock,
      expiryDate: h.expiryDate ? h.expiryDate.split("T")[0] : "",
      isActive: h.isActive,
    })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณาใส่ชื่อสมุนไพร"); return }
    setIsSaving(true)
    const payload = {
      ...form,
      expiryDate: form.expiryDate || undefined,
    }
    const res = editing ? await ttmHerbApi.update(editing.id, payload) : await ttmHerbApi.create(payload)
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else {
      toast.success(editing ? "แก้ไขสำเร็จ" : "เพิ่มสมุนไพรสำเร็จ")
      setShowDialog(false)
      fetchData()
    }
    setIsSaving(false)
  }

  const handleDelete = async (id: string) => {
    const res = await ttmHerbApi.delete(id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData() }
  }

  const handleAdjustStock = async (id: string, delta: number) => {
    const res = await ttmHerbApi.adjustStock(id, delta)
    if (res.error) toast.error("ปรับสต็อกไม่สำเร็จ: " + res.error)
    else { toast.success("ปรับสต็อกสำเร็จ"); fetchData() }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Button variant={showLowStock ? "default" : "outline"} size="sm" onClick={() => setShowLowStock(false)}>ทั้งหมด</Button>
          <Button variant={showLowStock ? "outline" : "default"} size="sm" onClick={() => setShowLowStock(true)}>
            <AlertTriangle className="h-3 w-3 mr-1" />สต็อกต่ำ
          </Button>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />เพิ่มสมุนไพร</Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ชื่อสมุนไพร</TableHead>
              <TableHead>ชื่อไทย</TableHead>
              <TableHead>สรรพคุณ</TableHead>
              <TableHead>หน่วย</TableHead>
              <TableHead>สต็อก</TableHead>
              <TableHead>สต็อกขั้นต่ำ</TableHead>
              <TableHead>วันหมดอายุ</TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
            ) : herbs.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground"><Leaf className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบสมุนไพร</TableCell></TableRow>
            ) : (
              herbs.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="font-medium">{h.name}</TableCell>
                  <TableCell>{h.thaiName || "-"}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{h.properties || "-"}</TableCell>
                  <TableCell>{h.unit}</TableCell>
                  <TableCell>
                    <span className={h.stock <= h.minStock ? "text-red-600 font-bold" : ""}>{h.stock}</span>
                  </TableCell>
                  <TableCell>{h.minStock}</TableCell>
                  <TableCell>{h.expiryDate ? h.expiryDate.split("T")[0] : "-"}</TableCell>
                  <TableCell>{h.isActive ? <Badge>ใช้งาน</Badge> : <Badge variant="secondary">ปิด</Badge>}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openEdit(h)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAdjustStock(h.id, 1)}><Plus className="h-4 w-4 mr-2" />เพิ่มสต็อก +1</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAdjustStock(h.id, -1)}><Trash2 className="h-4 w-4 mr-2" />ลดสต็อก -1</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive" onClick={() => handleDelete(h.id)}><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขสมุนไพร" : "เพิ่มสมุนไพร"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อสมุนไพร *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น Andrographis paniculata" />
              </div>
              <div className="space-y-2">
                <Label>ชื่อไทย</Label>
                <Input value={form.thaiName} onChange={(e) => setForm({ ...form, thaiName: e.target.value })} placeholder="เช่น ฟ้าทะลายโจร" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>สรรพคุณ</Label>
              <Textarea value={form.properties} onChange={(e) => setForm({ ...form, properties: e.target.value })} rows={2} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>หน่วย</Label>
                <Input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>สต็อก</Label>
                <Input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>สต็อกขั้นต่ำ</Label>
                <Input type="number" value={form.minStock} onChange={(e) => setForm({ ...form, minStock: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>วันหมดอายุ</Label>
              <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <Label>ใช้งาน</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ==================== Prescriptions Tab ====================

function PrescriptionsTab() {
  const [prescriptions, setPrescriptions] = React.useState<TTMPrescription[]>([])
  const [formulas, setFormulas] = React.useState<TTMFormula[]>([])
  const [herbs, setHerbs] = React.useState<TTMHerb[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [clinicName, setClinicName] = React.useState("")
  const [clinicPhone, setClinicPhone] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [selectedPrescription, setSelectedPrescription] = React.useState<TTMPrescription | null>(null)

  const [form, setForm] = React.useState({
    patientId: "",
    notes: "",
  })
  const [items, setItems] = React.useState<TTMPrescriptionItem[]>([])

  const fetchData = async () => {
    setIsLoading(true)
    const [pRes, fRes, hRes, ptRes, cRes] = await Promise.all([
      ttmPrescriptionApi.list(),
      ttmFormulaApi.list(),
      ttmHerbApi.list(),
      patientApi.list(),
      companyInfoApi.get(),
    ])
    if (pRes.data) setPrescriptions(pRes.data)
    if (fRes.data) setFormulas(fRes.data)
    if (hRes.data) setHerbs(hRes.data)
    if (ptRes.data) setPatients(ptRes.data)
    if (cRes.data) {
      setClinicName(cRes.data.companyName || "")
      setClinicPhone(cRes.data.phone || "")
    }
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const openCreate = () => {
    setForm({ patientId: "", notes: "" })
    setItems([])
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    if (items.length === 0) { toast.error("กรุณาเพิ่มรายการยา"); return }
    setIsSaving(true)
    const res = await ttmPrescriptionApi.create({ ...form, items })
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else {
      toast.success("สร้างใบจ่ายยาสำเร็จ")
      setShowDialog(false)
      fetchData()
    }
    setIsSaving(false)
  }

  const handleUpdateStatus = async (id: string, status: string) => {
    const res = await ttmPrescriptionApi.updateStatus(id, status)
    if (res.error) toast.error("อัพเดทไม่สำเร็จ: " + res.error)
    else { toast.success("อัพเดทสถานะสำเร็จ"); fetchData() }
  }

  const handlePrintLabels = async (p: TTMPrescription) => {
    // Fetch full prescription with items
    const res = await ttmPrescriptionApi.get(p.id)
    if (res.error || !res.data) { toast.error("โหลดข้อมูลไม่สำเร็จ"); return }
    const full = res.data
    if (!full.items || full.items.length === 0) { toast.error("ไม่มีรายการยาสำหรับพิมพ์ฉลาก"); return }

    generateTTMHerbLabelsPDF({
      clinicName,
      clinicPhone,
      patientName: full.patientName || "",
      dispensedDate: full.createdAt,
      items: full.items.map((item) => ({
        herbName: item.herbName || item.formulaName || "สมุนไพร",
        amount: item.amount,
        adjustedAmount: item.adjustedAmount,
        unit: item.unit,
        usageInstruction: item.usageInstruction,
      })),
    })
  }

  const addFormulaItem = (formulaId: string) => {
    const formula = formulas.find((f) => f.id === formulaId)
    if (!formula || !formula.items) return
    const newItems: TTMPrescriptionItem[] = formula.items.map((fi) => ({
      id: "",
      prescriptionId: "",
      formulaId: formula.id,
      formulaName: formula.name,
      herbId: fi.herbId,
      herbName: fi.herbName || "",
      amount: fi.amount,
      adjustedAmount: fi.amount,
      unit: fi.unit,
      usageInstruction: formula.usageInstruction,
    }))
    setItems([...items, ...newItems])
  }

  const addHerbItem = () => {
    setItems([...items, {
      id: "", prescriptionId: "", formulaId: "", formulaName: "",
      herbId: "", herbName: "", amount: 0, adjustedAmount: 0, unit: "กรัม", usageInstruction: "",
    }])
  }

  const updateItem = (idx: number, field: keyof TTMPrescriptionItem, value: string | number) => {
    const newItems = [...items]
    ;(newItems[idx] as any)[field] = value
    setItems(newItems)
  }

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx))
  }

  const statusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    pending: { label: "รอจ่าย", variant: "default" },
    dispensed: { label: "จ่ายแล้ว", variant: "secondary" },
    cancelled: { label: "ยกเลิก", variant: "destructive" },
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />จ่ายยา</Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>คนไข้</TableHead>
              <TableHead>จำนวนรายการ</TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead>วันที่</TableHead>
              <TableHead className="w-[60px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
            ) : prescriptions.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground"><Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบใบจ่ายยา</TableCell></TableRow>
            ) : (
              prescriptions.map((p) => (
                <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedPrescription(p)}>
                  <TableCell className="font-medium">{p.patientName || "-"}</TableCell>
                  <TableCell>{p.items?.length || 0} รายการ</TableCell>
                  <TableCell><Badge variant={statusLabel[p.status]?.variant || "default"}>{statusLabel[p.status]?.label || p.status}</Badge></TableCell>
                  <TableCell className="text-muted-foreground">{new Date(p.createdAt).toLocaleDateString("th-TH")}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handlePrintLabels(p)}><Printer className="h-4 w-4 mr-2" />พิมพ์ฉลากยา</DropdownMenuItem>
                        {p.status === "pending" && (
                          <DropdownMenuItem onClick={() => handleUpdateStatus(p.id, "dispensed")}><Pill className="h-4 w-4 mr-2" />ทำเครื่องหมายจ่ายแล้ว</DropdownMenuItem>
                        )}
                        {p.status !== "cancelled" && (
                          <DropdownMenuItem className="text-destructive" onClick={() => handleUpdateStatus(p.id, "cancelled")}><Trash2 className="h-4 w-4 mr-2" />ยกเลิก</DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>จ่ายยาสมุนไพร</DialogTitle>
            <DialogDescription>เลือกสูตรยาหรือเพิ่มสมุนไพรเดี่ยว ๆ พร้อมปรับปริมาณได้</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={form.patientId} onValueChange={(v) => setForm({ ...form, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">รายการยา</Label>
              <div className="flex gap-2">
                <Select onValueChange={(v) => addFormulaItem(v)}>
                  <SelectTrigger className="w-[200px]"><SelectValue placeholder="เพิ่มจากสูตรยา" /></SelectTrigger>
                  <SelectContent>
                    {formulas.map((f) => (
                      <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={addHerbItem}><Plus className="h-3 w-3 mr-1" />เพิ่มสมุนไพร</Button>
              </div>
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-2">ยังไม่มีรายการยา</p>
            ) : (
              <div className="space-y-2">
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-end p-2 border rounded">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">สมุนไพร / สูตรยา</Label>
                      {item.formulaId ? (
                        <Input value={item.formulaName || ""} readOnly className="bg-muted" />
                      ) : (
                        <Select value={item.herbId} onValueChange={(v) => {
                          const herb = herbs.find((h) => h.id === v)
                          updateItem(idx, "herbId", v)
                          if (herb) {
                            updateItem(idx, "herbName", herb.name)
                            updateItem(idx, "unit", herb.unit || "กรัม")
                          }
                        }}>
                          <SelectTrigger><SelectValue placeholder="เลือกสมุนไพร" /></SelectTrigger>
                          <SelectContent>
                            {herbs.map((h) => (
                              <SelectItem key={h.id} value={h.id}>{h.name}{h.thaiName ? ` (${h.thaiName})` : ""}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                    <div className="w-[80px] space-y-1">
                      <Label className="text-xs text-muted-foreground">ปริมาณ</Label>
                      <Input type="number" value={item.amount} onChange={(e) => updateItem(idx, "amount", parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="w-[90px] space-y-1">
                      <Label className="text-xs text-muted-foreground">ปริมาณปรับ</Label>
                      <Input type="number" value={item.adjustedAmount} onChange={(e) => updateItem(idx, "adjustedAmount", parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="w-[60px] space-y-1">
                      <Label className="text-xs text-muted-foreground">หน่วย</Label>
                      <Input value={item.unit} onChange={(e) => updateItem(idx, "unit", e.target.value)} />
                    </div>
                    <Button size="icon" variant="ghost" onClick={() => removeItem(idx)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                ))}
                {items.some((i) => i.usageInstruction) && (
                  <div className="space-y-1 mt-2">
                    <Label className="text-xs text-muted-foreground">วิธีใช้ (รวมทุกรายการ)</Label>
                    <Textarea
                      value={items.find((i) => i.usageInstruction)?.usageInstruction || ""}
                      onChange={(e) => {
                        const newItems = items.map((i) => ({ ...i, usageInstruction: e.target.value }))
                        setItems(newItems)
                      }}
                      rows={2}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!selectedPrescription} onOpenChange={(v) => !v && setSelectedPrescription(null)}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>รายละเอียดใบจ่ายยา</DialogTitle>
          </DialogHeader>
          {selectedPrescription && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">คนไข้:</span> {selectedPrescription.patientName}</div>
                <div><span className="text-muted-foreground">วันที่:</span> {new Date(selectedPrescription.createdAt).toLocaleDateString("th-TH")}</div>
                <div><span className="text-muted-foreground">สถานะ:</span> <Badge variant={statusLabel[selectedPrescription.status]?.variant}>{statusLabel[selectedPrescription.status]?.label}</Badge></div>
              </div>
              <Separator />
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>สมุนไพร/สูตรยา</TableHead>
                    <TableHead>ปริมาณ</TableHead>
                    <TableHead>หน่วย</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {selectedPrescription.items?.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.herbName || item.formulaName}</TableCell>
                      <TableCell>{item.adjustedAmount || item.amount}</TableCell>
                      <TableCell>{item.unit}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {selectedPrescription.notes && (
                <div><span className="text-muted-foreground text-sm">หมายเหตุ:</span> {selectedPrescription.notes}</div>
              )}
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => handlePrintLabels(selectedPrescription)}>
                  <Printer className="h-4 w-4 mr-2" />พิมพ์ฉลากยา
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
