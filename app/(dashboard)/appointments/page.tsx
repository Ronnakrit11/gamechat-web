"use client"

import * as React from "react"
import { Plus, CalendarDays, Clock, User, Stethoscope, ChevronLeft, ChevronRight, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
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
  appointmentApi, patientApi, doctorApi, clinicServiceApi, examinationRoomApi, bookingApi, companyInfoApi,
  type Appointment, type Patient, type Doctor, type ClinicService, type ExaminationRoom, type FreeSlot, type CompanyInfo2,
} from "@/lib/api"
import { loadImageAsBase64 } from "@/lib/pdf-generator"
import { generateAppointmentSlipPDF } from "@/lib/pdf-appointment-slip"
import { useClinic } from "@/contexts/clinic-context"

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  scheduled: { label: "นัดหมาย", variant: "outline" },
  confirmed: { label: "ยืนยัน", variant: "default" },
  arrived: { label: "มาถึง", variant: "default" },
  in_progress: { label: "กำลังรักษา", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  cancelled: { label: "ยกเลิก", variant: "destructive" },
  no_show: { label: "ไม่มา", variant: "destructive" },
}

export default function AppointmentsPage() {
  const { selectedClinicId } = useClinic()
  const [appointments, setAppointments] = React.useState<Appointment[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [services, setServices] = React.useState<ClinicService[]>([])
  const [rooms, setRooms] = React.useState<ExaminationRoom[]>([])
  const [selectedDate, setSelectedDate] = React.useState(new Date().toISOString().split("T")[0])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [todayStats, setTodayStats] = React.useState({ total: 0, completed: 0, waiting: 0 })
  const [freeSlots, setFreeSlots] = React.useState<FreeSlot[]>([])
  const [companyInfo, setCompanyInfo] = React.useState<CompanyInfo2 | null>(null)

  const [formData, setFormData] = React.useState({
    patientId: "", doctorId: "", serviceId: "", date: "", startTime: "", endTime: "",
    room: "", notes: "", isWalkin: false,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [apptRes, patRes, docRes, svcRes, statsRes, roomRes, slotsRes, compRes] = await Promise.all([
      appointmentApi.list(selectedDate, undefined, selectedClinicId || undefined),
      patientApi.list(),
      doctorApi.list(),
      clinicServiceApi.list(),
      appointmentApi.getTodayStats(),
      examinationRoomApi.list(),
      bookingApi.getFreeSlots(selectedDate),
      companyInfoApi.get(),
    ])
    if (apptRes.data) setAppointments(apptRes.data)
    if (patRes.data) setPatients(patRes.data)
    if (docRes.data) setDoctors(docRes.data)
    if (svcRes.data) setServices(svcRes.data)
    if (statsRes.data) setTodayStats(statsRes.data)
    if (roomRes.data) setRooms(roomRes.data)
    if (slotsRes.data?.slots) setFreeSlots(slotsRes.data.slots); else setFreeSlots([])
    if (compRes.data) setCompanyInfo(compRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedDate, selectedClinicId])

  const changeDate = (delta: number) => {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + delta)
    setSelectedDate(d.toISOString().split("T")[0])
  }

  const openCreateDialog = (walkin = false) => {
    setFormData({
      patientId: "", doctorId: "", serviceId: "", date: selectedDate,
      startTime: new Date().toISOString(), endTime: new Date(Date.now() + 30 * 60000).toISOString(),
      room: "", notes: "", isWalkin: walkin,
    })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.date) { toast.error("กรุณาเลือกวันที่"); return }
    setIsSaving(true)
    const res = await appointmentApi.create({ ...formData, clinicId: selectedClinicId })
    if (res.error) toast.error("สร้างนัดหมายไม่สำเร็จ: " + res.error)
    else { toast.success("สร้างนัดหมายสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    setIsSaving(false)
  }

  const handleStatusChange = async (id: string, status: string) => {
    const res = await appointmentApi.updateStatus(id, status)
    if (res.error) toast.error("อัพเดทสถานะไม่สำเร็จ")
    else { toast.success("อัพเดทสถานะสำเร็จ"); fetchData() }
  }

  const formatTime = (t: string) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
  const formatDateThai = (d: string) => new Date(d).toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  const handlePrintSlip = async (a: Appointment) => {
    let logoBase64: string | null = null
    if (companyInfo?.logoUrl) logoBase64 = await loadImageAsBase64(companyInfo.logoUrl)
    const pat = patients.find(p => p.id === a.patientId)
    generateAppointmentSlipPDF({
      clinicName: companyInfo?.companyName || "คลินิก",
      clinicAddress: companyInfo?.address || "",
      clinicPhone: companyInfo?.phone || "",
      logoBase64,
      patientName: a.patientName || (pat ? `${pat.firstName} ${pat.lastName}` : ""),
      patientHN: pat?.idCard || undefined,
      patientPhone: pat?.phone || undefined,
      appointmentDate: a.appointmentDate || a.startTime,
      startTime: a.startTime,
      endTime: a.endTime || undefined,
      doctorName: a.doctorName || undefined,
      serviceName: a.serviceName || undefined,
      room: a.room || undefined,
      notes: a.notes || undefined,
    })
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>นัดหมาย</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">นัดหมายวันนี้</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{todayStats.total}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">รอรับบริการ</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-orange-500">{todayStats.waiting}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">เสร็จสิ้น</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-green-500">{todayStats.completed}</div></CardContent>
          </Card>
        </div>

        {/* Date Navigation & Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => changeDate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-muted-foreground" />
              <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-auto" />
            </div>
            <Button variant="outline" size="icon" onClick={() => changeDate(1)}><ChevronRight className="h-4 w-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedDate(new Date().toISOString().split("T")[0])}>วันนี้</Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => openCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />Walk-in
            </Button>
            <Button onClick={() => openCreateDialog(false)}>
              <Plus className="h-4 w-4 mr-2" />นัดหมายใหม่
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{formatDateThai(selectedDate)}</p>

        {/* Free Slots */}
        {freeSlots.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4 text-green-500" />
                Slot ว่าง ({freeSlots.length} ช่วง)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {freeSlots.map((slot, i) => (
                  <Badge key={i} variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    {new Date(slot.startTime).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
                    {" - "}
                    {new Date(slot.endTime).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Appointment List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">กำลังโหลด...</div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarDays className="h-10 w-10 mx-auto mb-3 opacity-50" />
              <p>ไม่มีนัดหมายในวันนี้</p>
            </div>
          ) : (
            appointments.map((a) => {
              const st = statusMap[a.status] || { label: a.status, variant: "outline" as const }
              return (
                <Card key={a.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        {a.isWalkin && a.queueNumber > 0 && (
                          <div className="flex flex-col items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary font-bold">
                            <span className="text-xs">คิว</span>
                            <span>{a.queueNumber}</span>
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{formatTime(a.startTime)} - {formatTime(a.endTime)}</span>
                            <Badge variant={st.variant}>{st.label}</Badge>
                            {a.isWalkin && <Badge variant="outline">Walk-in</Badge>}
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            {a.patientName && <span className="flex items-center gap-1"><User className="h-3 w-3" />{a.patientName}</span>}
                            {a.doctorName && <span className="flex items-center gap-1"><Stethoscope className="h-3 w-3" />{a.doctorName}</span>}
                            {a.serviceName && <span>{a.serviceName}</span>}
                            {a.room && <span>ห้อง: {a.room}</span>}
                          </div>
                          {a.notes && <p className="text-xs text-muted-foreground mt-1">{a.notes}</p>}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => handlePrintSlip(a)} title="พิมพ์ใบนัด">
                          <Printer className="h-3.5 w-3.5" />
                        </Button>
                        {a.status === "scheduled" && (
                          <Button size="sm" variant="outline" onClick={() => handleStatusChange(a.id, "confirmed")}>ยืนยัน</Button>
                        )}
                        {(a.status === "confirmed" || a.status === "scheduled") && (
                          <Button size="sm" variant="outline" onClick={() => handleStatusChange(a.id, "arrived")}>มาถึง</Button>
                        )}
                        {a.status === "arrived" && (
                          <Button size="sm" onClick={() => handleStatusChange(a.id, "in_progress")}>เริ่มรักษา</Button>
                        )}
                        {a.status === "in_progress" && (
                          <Button size="sm" onClick={() => handleStatusChange(a.id, "completed")}>เสร็จสิ้น</Button>
                        )}
                        {!["completed", "cancelled", "no_show"].includes(a.status) && (
                          <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleStatusChange(a.id, "cancelled")}>ยกเลิก</Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      </div>

      {/* Create Appointment Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{formData.isWalkin ? "Walk-in" : "นัดหมายใหม่"}</DialogTitle>
            <DialogDescription>สร้างนัดหมายสำหรับคนไข้</DialogDescription>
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>แพทย์</Label>
                <Select value={formData.doctorId} onValueChange={(v) => setFormData({ ...formData, doctorId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                  <SelectContent>
                    {doctors.filter((d) => d.isActive).map((d) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>บริการ</Label>
                <Select value={formData.serviceId} onValueChange={(v) => {
                  const svc = services.find((s) => s.id === v)
                  setFormData({ ...formData, serviceId: v })
                  if (svc && formData.startTime) {
                    const start = new Date(formData.startTime)
                    const end = new Date(start.getTime() + svc.durationMinutes * 60000)
                    setFormData((prev) => ({ ...prev, serviceId: v, endTime: end.toISOString() }))
                  }
                }}>
                  <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                  <SelectContent>
                    {services.filter((s) => s.isActive).map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.durationMinutes} นาที)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>วันที่</Label>
              <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เวลาเริ่ม</Label>
                <Input type="time" onChange={(e) => {
                  const [h, m] = e.target.value.split(":")
                  const d = new Date(formData.date)
                  d.setHours(parseInt(h), parseInt(m), 0, 0)
                  setFormData({ ...formData, startTime: d.toISOString() })
                }} />
              </div>
              <div className="space-y-2">
                <Label>เวลาสิ้นสุด</Label>
                <Input type="time" onChange={(e) => {
                  const [h, m] = e.target.value.split(":")
                  const d = new Date(formData.date)
                  d.setHours(parseInt(h), parseInt(m), 0, 0)
                  setFormData({ ...formData, endTime: d.toISOString() })
                }} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ห้องตรวจ</Label>
              <Select value={formData.room} onValueChange={(v) => setFormData({ ...formData, room: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกห้องตรวจ" /></SelectTrigger>
                <SelectContent>
                  {rooms.filter((r) => r.isActive).map((r) => (
                    <SelectItem key={r.id} value={r.name}>{r.name}{r.floor ? ` (${r.floor})` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "สร้างนัดหมาย"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
