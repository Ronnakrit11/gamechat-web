"use client"

import * as React from "react"
import { Plus, Search, CalendarDays, Clock, User, ChevronLeft, ChevronRight } from "lucide-react"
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
  spaBookingApi, therapistApi, spaServiceApi, spaRoomApi, bookingApi,
  type SpaBooking, type Therapist, type SpaService, type SpaRoom, type FreeSlot,
} from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  booked: { label: "จองแล้ว", variant: "outline" },
  confirmed: { label: "ยืนยัน", variant: "default" },
  arrived: { label: "มาถึง", variant: "default" },
  in_service: { label: "กำลังให้บริการ", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  paid: { label: "ชำระแล้ว", variant: "secondary" },
  cancelled: { label: "ยกเลิก", variant: "destructive" },
  no_show: { label: "ไม่มา", variant: "destructive" },
}

export default function SpaBookingsPage() {
  const { selectedBranchId } = useSpaBranch()
  const [bookings, setBookings] = React.useState<SpaBooking[]>([])
  const [therapists, setTherapists] = React.useState<Therapist[]>([])
  const [services, setServices] = React.useState<SpaService[]>([])
  const [rooms, setRooms] = React.useState<SpaRoom[]>([])
  const [selectedDate, setSelectedDate] = React.useState(new Date().toISOString().split("T")[0])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [todayStats, setTodayStats] = React.useState({ total: 0, completed: 0, waiting: 0 })
  const [freeSlots, setFreeSlots] = React.useState<FreeSlot[]>([])

  const [formData, setFormData] = React.useState({
    customerName: "", customerPhone: "", serviceId: "", therapistId: "", roomId: "",
    date: "", startTime: "", endTime: "", notes: "", isWalkin: false,
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [bRes, tRes, sRes, rRes, statsRes, slotsRes] = await Promise.all([
      spaBookingApi.list(selectedDate, undefined, selectedBranchId || undefined),
      therapistApi.list(selectedBranchId || undefined),
      spaServiceApi.list(selectedBranchId || undefined),
      spaRoomApi.list(selectedBranchId || undefined),
      spaBookingApi.todayStats(),
      bookingApi.getFreeSlots(selectedDate),
    ])
    if (bRes.data) setBookings(bRes.data)
    if (tRes.data) setTherapists(tRes.data.filter(t => t.isActive))
    if (sRes.data) setServices(sRes.data.filter(s => s.isActive))
    if (rRes.data) setRooms(rRes.data.filter(r => r.isActive))
    if (statsRes.data) setTodayStats(statsRes.data)
    if (slotsRes.data?.slots) setFreeSlots(slotsRes.data.slots); else setFreeSlots([])
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [selectedDate, selectedBranchId])

  const changeDate = (delta: number) => {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + delta)
    setSelectedDate(d.toISOString().split("T")[0])
  }

  const openCreateDialog = () => {
    setFormData({
      customerName: "", customerPhone: "", serviceId: "", therapistId: "", roomId: "",
      date: selectedDate, startTime: "10:00", endTime: "11:00", notes: "", isWalkin: false,
    })
    setIsDialogOpen(true)
  }

  const handleServiceChange = (serviceId: string) => {
    const svc = services.find(s => s.id === serviceId)
    if (svc && formData.startTime) {
      const [h, m] = formData.startTime.split(":").map(Number)
      const endDate = new Date(2000, 0, 1, h, m + svc.durationMinutes)
      const endTime = `${String(endDate.getHours()).padStart(2, "0")}:${String(endDate.getMinutes()).padStart(2, "0")}`
      setFormData({ ...formData, serviceId, endTime })
    } else {
      setFormData({ ...formData, serviceId })
    }
  }

  const handleSave = async () => {
    if (!formData.customerName) { toast.error("กรุณากรอกชื่อลูกค้า"); return }
    if (!formData.date || !formData.startTime || !formData.endTime) { toast.error("กรุณาเลือกวันที่และเวลา"); return }
    setIsSaving(true)

    const startTime = new Date(`${formData.date}T${formData.startTime}:00+07:00`).toISOString()
    const endTime = new Date(`${formData.date}T${formData.endTime}:00+07:00`).toISOString()

    const res = await spaBookingApi.create({
      branchId: selectedBranchId || undefined,
      customerName: formData.customerName,
      customerPhone: formData.customerPhone,
      serviceId: formData.serviceId,
      therapistId: formData.therapistId,
      roomId: formData.roomId,
      date: formData.date,
      startTime,
      endTime,
      notes: formData.notes,
      isWalkin: formData.isWalkin,
    } as Record<string, unknown> as Partial<SpaBooking>)

    if (res.error) toast.error("สร้างไม่สำเร็จ: " + res.error)
    else { toast.success("สร้างการจองสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    setIsSaving(false)
  }

  const handleStatusChange = async (id: string, status: string) => {
    const res = await spaBookingApi.updateStatus(id, status)
    if (res.error) toast.error("อัปเดตไม่สำเร็จ: " + res.error)
    else { toast.success("อัปเดตสถานะสำเร็จ"); fetchData() }
  }

  const formatTime = (t: string) => {
    try { return new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) } catch { return "-" }
  }

  const displayDate = new Date(selectedDate).toLocaleDateString("th-TH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>จองคิวสปา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">จองวันนี้</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold">{todayStats.total}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">เสร็จแล้ว</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-green-600">{todayStats.completed}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">รอคิว</CardTitle></CardHeader>
            <CardContent><div className="text-2xl font-bold text-orange-600">{todayStats.waiting}</div></CardContent>
          </Card>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => changeDate(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-[180px]" />
            </div>
            <Button variant="outline" size="icon" onClick={() => changeDate(1)}><ChevronRight className="h-4 w-4" /></Button>
            <span className="text-sm text-muted-foreground ml-2">{displayDate}</span>
          </div>
          <Button onClick={openCreateDialog}><Plus className="h-4 w-4 mr-2" />จองคิวใหม่</Button>
        </div>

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

        {/* Booking List */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
          ) : bookings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CalendarDays className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>ไม่มีการจองในวันนี้</p>
            </div>
          ) : (
            bookings.map((b) => (
              <Card key={b.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {b.queueNumber > 0 && (
                        <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-lg">
                          {b.queueNumber}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold">{b.customerName || "ไม่ระบุชื่อ"}</span>
                          {b.customerPhone && <span className="text-sm text-muted-foreground">({b.customerPhone})</span>}
                          {b.isWalkin && <Badge variant="outline" className="text-xs">Walk-in</Badge>}
                        </div>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatTime(b.startTime)} - {formatTime(b.endTime)}</span>
                          {b.serviceName && <span>{b.serviceName}</span>}
                          {b.therapistName && <span>| {b.therapistName}</span>}
                          {b.roomName && <span>| {b.roomName}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={statusConfig[b.status]?.variant || "outline"}>
                        {statusConfig[b.status]?.label || b.status}
                      </Badge>
                      <Select value={b.status} onValueChange={(v) => handleStatusChange(b.id, v)}>
                        <SelectTrigger className="w-[140px] h-8 text-xs">
                          <SelectValue placeholder="เปลี่ยนสถานะ" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="booked">จองแล้ว</SelectItem>
                          <SelectItem value="confirmed">ยืนยัน</SelectItem>
                          <SelectItem value="arrived">มาถึง</SelectItem>
                          <SelectItem value="in_service">กำลังให้บริการ</SelectItem>
                          <SelectItem value="completed">เสร็จสิ้น</SelectItem>
                          <SelectItem value="paid">ชำระแล้ว</SelectItem>
                          <SelectItem value="cancelled">ยกเลิก</SelectItem>
                          <SelectItem value="no_show">ไม่มา</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  {b.notes && <p className="text-sm text-muted-foreground mt-2 pl-14">{b.notes}</p>}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Create Booking Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>จองคิวใหม่</DialogTitle>
            <DialogDescription>กรอกข้อมูลการจองสปา</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อลูกค้า *</Label>
                <Input value={formData.customerName} onChange={(e) => setFormData({ ...formData, customerName: e.target.value })} placeholder="ชื่อลูกค้า" />
              </div>
              <div className="space-y-2">
                <Label>เบอร์โทร</Label>
                <Input value={formData.customerPhone} onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>บริการ</Label>
              <Select value={formData.serviceId} onValueChange={handleServiceChange}>
                <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                <SelectContent>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name} ({s.durationMinutes} นาที - {s.price.toLocaleString()} บาท)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เทอราปิสต์</Label>
                <Select value={formData.therapistId} onValueChange={(v) => setFormData({ ...formData, therapistId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกเทอราปิสต์" /></SelectTrigger>
                  <SelectContent>
                    {therapists.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}{t.nickname ? ` (${t.nickname})` : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ห้อง</Label>
                <Select value={formData.roomId} onValueChange={(v) => setFormData({ ...formData, roomId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกห้อง" /></SelectTrigger>
                  <SelectContent>
                    {rooms.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>วันที่ *</Label>
                <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>เวลาเริ่ม *</Label>
                <Input type="time" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>เวลาสิ้นสุด *</Label>
                <Input type="time" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="walkin" checked={formData.isWalkin} onChange={(e) => setFormData({ ...formData, isWalkin: e.target.checked })} className="rounded" />
              <Label htmlFor="walkin">Walk-in (ลูกค้ามาหน้าร้าน)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "จองคิว"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
