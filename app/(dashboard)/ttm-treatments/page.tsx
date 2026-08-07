"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, HandHeart, Clock, Tag } from "lucide-react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  ttmTreatmentApi, ttmTreatmentTypeApi, patientApi, doctorApi,
  type TTMTreatment, type TTMTreatmentType, type Patient, type Doctor,
} from "@/lib/api"

const formatDate = (d: string) => {
  if (!d) return "-"
  try {
    return new Date(d).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
  } catch {
    return d
  }
}

const parsePositions = (p: string): string[] => {
  if (!p) return []
  try {
    const arr = JSON.parse(p)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

const formatPrice = (price: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(price || 0)

export default function TTMTreatmentsPage() {
  const [treatments, setTreatments] = React.useState<TTMTreatment[]>([])
  const [treatmentTypes, setTreatmentTypes] = React.useState<TTMTreatmentType[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Treatment dialog state
  const [isTreatmentDialogOpen, setIsTreatmentDialogOpen] = React.useState(false)
  const [editingTreatment, setEditingTreatment] = React.useState<TTMTreatment | null>(null)
  const [deletingTreatment, setDeletingTreatment] = React.useState<TTMTreatment | null>(null)
  const [isTreatmentDeleteOpen, setIsTreatmentDeleteOpen] = React.useState(false)
  const [isSavingTreatment, setIsSavingTreatment] = React.useState(false)
  const [treatmentForm, setTreatmentForm] = React.useState({
    patientId: "",
    treatmentTypeId: "",
    durationMin: 0,
    positions: "",
    therapistId: "",
    notes: "",
    treatedAt: "",
  })

  // Treatment type dialog state
  const [isTypeDialogOpen, setIsTypeDialogOpen] = React.useState(false)
  const [editingType, setEditingType] = React.useState<TTMTreatmentType | null>(null)
  const [deletingType, setDeletingType] = React.useState<TTMTreatmentType | null>(null)
  const [isTypeDeleteOpen, setIsTypeDeleteOpen] = React.useState(false)
  const [isSavingType, setIsSavingType] = React.useState(false)
  const [typeForm, setTypeForm] = React.useState({
    name: "",
    category: "thai" as "thai" | "chinese",
    defaultDurationMin: 60,
    price: 0,
    isActive: true,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [tRes, ttRes, pRes, dRes] = await Promise.all([
      ttmTreatmentApi.list(),
      ttmTreatmentTypeApi.list(),
      patientApi.list(),
      doctorApi.list(),
    ])
    if (tRes.data) setTreatments(tRes.data)
    if (ttRes.data) setTreatmentTypes(ttRes.data)
    if (pRes.data) setPatients(pRes.data)
    if (dRes.data) setDoctors(dRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const patientName = (id: string) => {
    const p = patients.find((x) => x.id === id)
    return p ? `${p.firstName} ${p.lastName}` : id || "-"
  }
  const doctorName = (id: string) => {
    const d = doctors.find((x) => x.id === id)
    return d ? d.name : id || "-"
  }
  const treatmentTypeName = (id: string) => {
    const t = treatmentTypes.find((x) => x.id === id)
    return t ? t.name : "-"
  }

  // ---- Treatment handlers ----
  const openCreateTreatment = () => {
    setEditingTreatment(null)
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    setTreatmentForm({
      patientId: "",
      treatmentTypeId: "",
      durationMin: 0,
      positions: "",
      therapistId: "",
      notes: "",
      treatedAt: now.toISOString().slice(0, 16),
    })
    setIsTreatmentDialogOpen(true)
  }

  const openEditTreatment = (t: TTMTreatment) => {
    setEditingTreatment(t)
    const treatedAtLocal = t.treatedAt ? new Date(t.treatedAt) : new Date()
    treatedAtLocal.setMinutes(treatedAtLocal.getMinutes() - treatedAtLocal.getTimezoneOffset())
    setTreatmentForm({
      patientId: t.patientId || "",
      treatmentTypeId: t.treatmentTypeId || "",
      durationMin: t.durationMin || 0,
      positions: parsePositions(t.positions).join(", "),
      therapistId: t.therapistId || "",
      notes: t.notes || "",
      treatedAt: treatedAtLocal.toISOString().slice(0, 16),
    })
    setIsTreatmentDialogOpen(true)
  }

  const handleTreatmentTypeChange = (typeId: string) => {
    setTreatmentForm((prev) => {
      const tt = treatmentTypes.find((x) => x.id === typeId)
      return {
        ...prev,
        treatmentTypeId: typeId,
        durationMin: prev.durationMin === 0 && tt ? tt.defaultDurationMin : prev.durationMin,
      }
    })
  }

  const handleSaveTreatment = async () => {
    if (!treatmentForm.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    if (!treatmentForm.treatmentTypeId) { toast.error("กรุณาเลือกประเภทการรักษา"); return }
    if (!treatmentForm.therapistId) { toast.error("กรุณาเลือกผู้รักษา"); return }
    setIsSavingTreatment(true)
    const positionsJson = JSON.stringify(
      treatmentForm.positions.split(",").map((s) => s.trim()).filter(Boolean)
    )
    const payload = {
      patientId: treatmentForm.patientId,
      treatmentTypeId: treatmentForm.treatmentTypeId,
      durationMin: Number(treatmentForm.durationMin) || 0,
      positions: positionsJson,
      therapistId: treatmentForm.therapistId,
      notes: treatmentForm.notes,
      treatedAt: treatmentForm.treatedAt ? new Date(treatmentForm.treatedAt).toISOString() : new Date().toISOString(),
    }
    if (editingTreatment) {
      const res = await ttmTreatmentApi.update(editingTreatment.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขการรักษาสำเร็จ"); fetchData(); setIsTreatmentDialogOpen(false) }
    } else {
      const res = await ttmTreatmentApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มการรักษาสำเร็จ"); fetchData(); setIsTreatmentDialogOpen(false) }
    }
    setIsSavingTreatment(false)
  }

  const handleDeleteTreatment = async () => {
    if (!deletingTreatment) return
    setIsSavingTreatment(true)
    const res = await ttmTreatmentApi.delete(deletingTreatment.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบการรักษาสำเร็จ"); fetchData(); setIsTreatmentDeleteOpen(false) }
    setIsSavingTreatment(false)
  }

  // ---- Treatment type handlers ----
  const openCreateType = () => {
    setEditingType(null)
    setTypeForm({ name: "", category: "thai", defaultDurationMin: 60, price: 0, isActive: true })
    setIsTypeDialogOpen(true)
  }

  const openEditType = (t: TTMTreatmentType) => {
    setEditingType(t)
    setTypeForm({
      name: t.name || "",
      category: (t.category as "thai" | "chinese") || "thai",
      defaultDurationMin: t.defaultDurationMin || 0,
      price: t.price || 0,
      isActive: t.isActive,
    })
    setIsTypeDialogOpen(true)
  }

  const handleSaveType = async () => {
    if (!typeForm.name) { toast.error("กรุณากรอกชื่อประเภทการรักษา"); return }
    setIsSavingType(true)
    const payload = {
      name: typeForm.name,
      category: typeForm.category,
      defaultDurationMin: Number(typeForm.defaultDurationMin) || 0,
      price: Number(typeForm.price) || 0,
      isActive: typeForm.isActive,
    }
    if (editingType) {
      const res = await ttmTreatmentTypeApi.update(editingType.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขประเภทการรักษาสำเร็จ"); fetchData(); setIsTypeDialogOpen(false) }
    } else {
      const res = await ttmTreatmentTypeApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มประเภทการรักษาสำเร็จ"); fetchData(); setIsTypeDialogOpen(false) }
    }
    setIsSavingType(false)
  }

  const handleDeleteType = async () => {
    if (!deletingType) return
    setIsSavingType(true)
    const res = await ttmTreatmentTypeApi.delete(deletingType.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบประเภทการรักษาสำเร็จ"); fetchData(); setIsTypeDeleteOpen(false) }
    setIsSavingType(false)
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>การรักษา (แพทย์แผนไทย)</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><HandHeart className="h-6 w-6" />การรักษา (แพทย์แผนไทย)</h1>
          <p className="text-muted-foreground">จัดการบันทึกการรักษาและประเภทการรักษา</p>
        </div>

        <Tabs defaultValue="treatments">
          <TabsList>
            <TabsTrigger value="treatments" className="gap-1.5"><HandHeart className="h-4 w-4" />บันทึกการรักษา</TabsTrigger>
            <TabsTrigger value="types" className="gap-1.5"><Tag className="h-4 w-4" />ประเภทการรักษา</TabsTrigger>
          </TabsList>

          {/* ===== Treatments Tab ===== */}
          <TabsContent value="treatments" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">บันทึกการรักษา</h2>
                <p className="text-sm text-muted-foreground">รายการการรักษาทั้งหมด</p>
              </div>
              <Button onClick={openCreateTreatment}><Plus className="h-4 w-4 mr-2" />เพิ่มการรักษา</Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>คนไข้</TableHead>
                    <TableHead>ประเภทการรักษา</TableHead>
                    <TableHead className="text-right">ระยะเวลา (นาที)</TableHead>
                    <TableHead>ตำแหน่งที่รักษา</TableHead>
                    <TableHead>วันที่รักษา</TableHead>
                    <TableHead>หมายเหตุ</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : treatments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        <HandHeart className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบบันทึกการรักษา
                      </TableCell>
                    </TableRow>
                  ) : (
                    treatments.map((t) => {
                      const positions = parsePositions(t.positions)
                      return (
                        <TableRow key={t.id}>
                          <TableCell className="font-medium">{t.patientName || patientName(t.patientId)}</TableCell>
                          <TableCell>{t.treatmentName || treatmentTypeName(t.treatmentTypeId)}</TableCell>
                          <TableCell className="text-right">{t.durationMin}</TableCell>
                          <TableCell>
                            {positions.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {positions.map((p, i) => (
                                  <Badge key={i} variant="secondary" className="text-xs">{p}</Badge>
                                ))}
                              </div>
                            ) : "-"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{formatDate(t.treatedAt)}</TableCell>
                          <TableCell className="text-muted-foreground max-w-[200px] truncate">{t.notes || "-"}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openEditTreatment(t)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                                <DropdownMenuItem onClick={() => { setDeletingTreatment(t); setIsTreatmentDeleteOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ===== Treatment Types Tab ===== */}
          <TabsContent value="types" className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">ประเภทการรักษา</h2>
                <p className="text-sm text-muted-foreground">เช่น นวดไทย, ประคบสมุนไพร, อบสมุนไพร, ทับหม้อเกลือ, กัวซา, ครอบแก้ว, ฝังเข็ม</p>
              </div>
              <Button onClick={openCreateType}><Plus className="h-4 w-4 mr-2" />เพิ่มประเภท</Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อ</TableHead>
                    <TableHead>หมวดหมู่</TableHead>
                    <TableHead className="text-right">ระยะเวลาเริ่มต้น (นาที)</TableHead>
                    <TableHead className="text-right">ราคา</TableHead>
                    <TableHead>สถานะ</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : treatmentTypes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        <Tag className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบประเภทการรักษา
                      </TableCell>
                    </TableRow>
                  ) : (
                    treatmentTypes.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell className="font-medium">{t.name}</TableCell>
                        <TableCell>
                          <Badge variant={t.category === "thai" ? "default" : "secondary"}>
                            {t.category === "thai" ? "แผนไทย" : "แผนจีน"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{t.defaultDurationMin}</TableCell>
                        <TableCell className="text-right">{formatPrice(t.price)}</TableCell>
                        <TableCell><Badge variant={t.isActive ? "default" : "secondary"}>{t.isActive ? "ใช้งาน" : "ปิด"}</Badge></TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditType(t)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setDeletingType(t); setIsTypeDeleteOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* ===== Treatment Create/Edit Dialog ===== */}
      <Dialog open={isTreatmentDialogOpen} onOpenChange={setIsTreatmentDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editingTreatment ? "แก้ไขการรักษา" : "เพิ่มการรักษาใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลการรักษา</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={treatmentForm.patientId} onValueChange={(v) => setTreatmentForm({ ...treatmentForm, patientId: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>ประเภทการรักษา *</Label>
              <Select value={treatmentForm.treatmentTypeId} onValueChange={handleTreatmentTypeChange}>
                <SelectTrigger className="w-full"><SelectValue placeholder="เลือกประเภทการรักษา" /></SelectTrigger>
                <SelectContent>
                  {treatmentTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ระยะเวลา (นาที)</Label>
                <Input type="number" min="0" value={treatmentForm.durationMin} onChange={(e) => setTreatmentForm({ ...treatmentForm, durationMin: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>วันที่รักษา</Label>
                <Input type="datetime-local" value={treatmentForm.treatedAt} onChange={(e) => setTreatmentForm({ ...treatmentForm, treatedAt: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ตำแหน่งที่รักษา</Label>
              <Input value={treatmentForm.positions} onChange={(e) => setTreatmentForm({ ...treatmentForm, positions: e.target.value })} placeholder="คั่นด้วยจุลภาค เช่น หลัง, ไหล่, คอ" />
              <p className="text-xs text-muted-foreground">ใส่หลายตำแหน่งคั่นด้วยจุลภาค (,)</p>
            </div>
            <div className="space-y-2">
              <Label>ผู้รักษา *</Label>
              <Select value={treatmentForm.therapistId} onValueChange={(v) => setTreatmentForm({ ...treatmentForm, therapistId: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="เลือกผู้รักษา" /></SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={treatmentForm.notes} onChange={(e) => setTreatmentForm({ ...treatmentForm, notes: e.target.value })} rows={2} placeholder="รายละเอียดเพิ่มเติม" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTreatmentDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveTreatment} disabled={isSavingTreatment}>{isSavingTreatment ? "กำลังบันทึก..." : editingTreatment ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Treatment Delete Dialog ===== */}
      <Dialog open={isTreatmentDeleteOpen} onOpenChange={setIsTreatmentDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>ยืนยันการลบ</DialogTitle>
            <DialogDescription>คุณแน่ใจหรือไม่ว่าต้องการลบการรักษาของ "{deletingTreatment?.patientName || (deletingTreatment ? patientName(deletingTreatment.patientId) : "")}"?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTreatmentDeleteOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDeleteTreatment} disabled={isSavingTreatment}>{isSavingTreatment ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Treatment Type Create/Edit Dialog ===== */}
      <Dialog open={isTypeDialogOpen} onOpenChange={setIsTypeDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editingType ? "แก้ไขประเภทการรักษา" : "เพิ่มประเภทการรักษาใหม่"}</DialogTitle>
            <DialogDescription>เช่น นวดไทย, ประคบสมุนไพร, อบสมุนไพร, ทับหม้อเกลือ, กัวซา, ครอปแก้ว, ฝังเข็ม</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อ *</Label>
              <Input value={typeForm.name} onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })} placeholder="เช่น นวดไทย" />
            </div>
            <div className="space-y-2">
              <Label>หมวดหมู่</Label>
              <Select value={typeForm.category} onValueChange={(v: "thai" | "chinese") => setTypeForm({ ...typeForm, category: v })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="thai">แผนไทย</SelectItem>
                  <SelectItem value="chinese">แผนจีน</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ระยะเวลาเริ่มต้น (นาที)</Label>
                <Input type="number" min="0" value={typeForm.defaultDurationMin} onChange={(e) => setTypeForm({ ...typeForm, defaultDurationMin: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>ราคา (บาท)</Label>
                <Input type="number" min="0" step="0.01" value={typeForm.price} onChange={(e) => setTypeForm({ ...typeForm, price: parseFloat(e.target.value) || 0 })} />
              </div>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <Label>เปิดใช้งาน</Label>
              <Switch checked={typeForm.isActive} onCheckedChange={(c) => setTypeForm({ ...typeForm, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTypeDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveType} disabled={isSavingType}>{isSavingType ? "กำลังบันทึก..." : editingType ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Treatment Type Delete Dialog ===== */}
      <Dialog open={isTypeDeleteOpen} onOpenChange={setIsTypeDeleteOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>ยืนยันการลบ</DialogTitle>
            <DialogDescription>คุณแน่ใจหรือไม่ว่าต้องการลบประเภทการรักษา "{deletingType?.name}"?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTypeDeleteOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDeleteType} disabled={isSavingType}>{isSavingType ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
