"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, CalendarDays, Check, X } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  ttmAppointmentApi, patientApi, doctorApi, ttmPackagePurchaseApi,
  type TTMAppointment, type Patient, type Doctor, type TTMPackagePurchase,
} from "@/lib/api"

const appointmentTypeMap: Record<string, string> = {
  massage: "นัดนวด",
  followup: "นัดติดตามอาการ",
  medicine_pickup: "นัดรับยา",
  course: "นัดคอร์ส",
}

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" }> = {
  scheduled: { label: "นัดแล้ว", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  cancelled: { label: "ยกเลิก", variant: "destructive" },
}

export default function TTMAppointmentsPage() {
  const [appointments, setAppointments] = React.useState<TTMAppointment[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [packagePurchases, setPackagePurchases] = React.useState<TTMPackagePurchase[]>([])
  const [selectedDate, setSelectedDate] = React.useState(new Date().toISOString().split("T")[0])
  const [selectedType, setSelectedType] = React.useState<string>("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingAppt, setEditingAppt] = React.useState<TTMAppointment | null>(null)
  const [deletingAppt, setDeletingAppt] = React.useState<TTMAppointment | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    patientId: "",
    appointmentType: "massage",
    appointmentDate: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    endTime: "10:00",
    therapistId: "",
    packagePurchaseId: "",
    notes: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [apptRes, patRes, docRes] = await Promise.all([
      ttmAppointmentApi.list(selectedDate || undefined, selectedType || undefined),
      patientApi.list(),
      doctorApi.list(),
    ])
    if (apptRes.data) setAppointments(apptRes.data)
    if (patRes.data) setPatients(patRes.data)
    if (docRes.data) setDoctors(docRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedDate, selectedType])

  const fetchPackagePurchases = async () => {
    const res = await ttmPackagePurchaseApi.list(undefined, "active")
    if (res.data) setPackagePurchases(res.data)
  }

  const openCreateDialog = () => {
    setEditingAppt(null)
    setFormData({
      patientId: "",
      appointmentType: "massage",
      appointmentDate: selectedDate || new Date().toISOString().split("T")[0],
      startTime: "09:00",
      endTime: "10:00",
      therapistId: "",
      packagePurchaseId: "",
      notes: "",
    })
    setIsDialogOpen(true)
  }

  const openEditDialog = (a: TTMAppointment) => {
    setEditingAppt(a)
    setFormData({
      patientId: a.patientId,
      appointmentType: a.appointmentType,
      appointmentDate: a.appointmentDate ? a.appointmentDate.split("T")[0] : new Date().toISOString().split("T")[0],
      startTime: a.startTime || "09:00",
      endTime: a.endTime || "10:00",
      therapistId: a.therapistId || "",
      packagePurchaseId: a.packagePurchaseId || "",
      notes: a.notes || "",
    })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    if (!formData.appointmentDate) { toast.error("กรุณาเลือกวันที่"); return }
    setIsSaving(true)
    const payload = {
      patientId: formData.patientId,
      appointmentType: formData.appointmentType,
      appointmentDate: formData.appointmentDate,
      startTime: formData.startTime,
      endTime: formData.endTime,
      therapistId: formData.therapistId || undefined,
      packagePurchaseId: formData.appointmentType === "course" ? (formData.packagePurchaseId || undefined) : undefined,
      notes: formData.notes || undefined,
    }
    if (editingAppt) {
      const res = await ttmAppointmentApi.update(editingAppt.id, payload)
      if (res.error) toast.error("แก้ไขนัดหมายไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขนัดหมายสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    } else {
      const res = await ttmAppointmentApi.create(payload)
      if (res.error) toast.error("สร้างนัดหมายไม่สำเร็จ: " + res.error)
      else { toast.success("สร้างนัดหมายสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleStatusChange = async (id: string, status: string) => {
    const res = await ttmAppointmentApi.updateStatus(id, status)
    if (res.error) toast.error("อัพเดทสถานะไม่สำเร็จ")
    else { toast.success("อัพเดทสถานะสำเร็จ"); fetchData() }
  }

  const handleDelete = async () => {
    if (!deletingAppt) return
    setIsSaving(true)
    const res = await ttmAppointmentApi.delete(deletingAppt.id)
    if (res.error) toast.error("ลบนัดหมายไม่สำเร็จ: " + res.error)
    else { toast.success("ลบนัดหมายสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  const clearFilters = () => {
    setSelectedDate(new Date().toISOString().split("T")[0])
    setSelectedType("")
  }

  const formatDateThai = (d: string) => {
    if (!d) return "-"
    return new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
  }

  const getTherapistName = (id: string) => {
    const doc = doctors.find((d) => d.id === id)
    return doc ? doc.name : "-"
  }

  const getPatientName = (a: TTMAppointment) => {
    if (a.patientName) return a.patientName
    const pat = patients.find((p) => p.id === a.patientId)
    return pat ? `${pat.firstName} ${pat.lastName}` : "-"
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>นัดหมาย (แพทย์แผนไทย)</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">นัดหมาย (แพทย์แผนไทย)</h1>
            <p className="text-muted-foreground">จัดการนัดหมายแพทย์แผนไทย</p>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />สร้างนัดหมาย</Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-muted-foreground" />
            <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-auto" />
          </div>
          <Select value={selectedType} onValueChange={(v) => setSelectedType(v === "all" ? "" : v)}>
            <SelectTrigger className="w-[180px]"><SelectValue placeholder="ประเภทนัด" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทั้งหมด</SelectItem>
              <SelectItem value="massage">นัดนวด</SelectItem>
              <SelectItem value="followup">นัดติดตามอาการ</SelectItem>
              <SelectItem value="medicine_pickup">นัดรับยา</SelectItem>
              <SelectItem value="course">นัดคอร์ส</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={clearFilters}>ทั้งหมด</Button>
        </div>

        {/* Appointment Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>คนไข้</TableHead>
                <TableHead>ประเภทนัด</TableHead>
                <TableHead>วันที่</TableHead>
                <TableHead>เวลา</TableHead>
                <TableHead>ผู้รักษา</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : appointments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <CalendarDays className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบนัดหมาย
                  </TableCell>
                </TableRow>
              ) : (
                appointments.map((a) => {
                  const st = statusMap[a.status] || { label: a.status, variant: "secondary" as const }
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-medium">{getPatientName(a)}</TableCell>
                      <TableCell>{appointmentTypeMap[a.appointmentType] || a.appointmentType}</TableCell>
                      <TableCell>{formatDateThai(a.appointmentDate)}</TableCell>
                      <TableCell>{a.startTime} - {a.endTime}</TableCell>
                      <TableCell>{getTherapistName(a.therapistId)}</TableCell>
                      <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditDialog(a)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                            {a.status === "scheduled" && (
                              <DropdownMenuItem onClick={() => handleStatusChange(a.id, "completed")}><Check className="h-4 w-4 mr-2" />ทำเสร็จ</DropdownMenuItem>
                            )}
                            {a.status === "scheduled" && (
                              <DropdownMenuItem onClick={() => handleStatusChange(a.id, "cancelled")}><X className="h-4 w-4 mr-2" />ยกเลิก</DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => { setDeletingAppt(a); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingAppt ? "แก้ไขนัดหมาย" : "สร้างนัดหมาย"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลนัดหมายแพทย์แผนไทย</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>คนไข้</Label>
              <Select value={formData.patientId} onValueChange={(v) => setFormData({ ...formData, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>ประเภทนัด</Label>
              <Select value={formData.appointmentType} onValueChange={(v) => {
                setFormData({ ...formData, appointmentType: v, packagePurchaseId: "" })
                if (v === "course") fetchPackagePurchases()
              }}>
                <SelectTrigger><SelectValue placeholder="เลือกประเภทนัด" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="massage">นัดนวด</SelectItem>
                  <SelectItem value="followup">นัดติดตามอาการ</SelectItem>
                  <SelectItem value="medicine_pickup">นัดรับยา</SelectItem>
                  <SelectItem value="course">นัดคอร์ส</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>วันที่</Label>
                <Input type="date" value={formData.appointmentDate} onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>เวลาเริ่ม</Label>
                <Input type="text" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} placeholder="09:00" />
              </div>
              <div className="space-y-2">
                <Label>เวลาสิ้นสุด</Label>
                <Input type="text" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} placeholder="10:00" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ผู้รักษา</Label>
              <Select value={formData.therapistId} onValueChange={(v) => setFormData({ ...formData, therapistId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกผู้รักษา" /></SelectTrigger>
                <SelectContent>
                  {doctors.filter((d) => d.isActive).map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {formData.appointmentType === "course" && (
              <div className="space-y-2">
                <Label>แพ็กเกจที่ซื้อ</Label>
                <Select value={formData.packagePurchaseId} onValueChange={(v) => setFormData({ ...formData, packagePurchaseId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกแพ็กเกจ" /></SelectTrigger>
                  <SelectContent>
                    {packagePurchases.map((pp) => (
                      <SelectItem key={pp.id} value={pp.id}>
                        {pp.packageName || pp.purchaseNumber} (เหลือ {pp.remainingSessions}/{pp.totalSessions})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingAppt ? "อัพเดท" : "สร้าง"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบนัดหมาย</DialogTitle>
            <DialogDescription>คุณต้องการลบนัดหมายของ &quot;{deletingAppt ? getPatientName(deletingAppt) : ""}&quot; หรือไม่?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>{isSaving ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
