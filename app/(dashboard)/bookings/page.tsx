"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Loader2,
  Link2,
  Link2Off,
  Clock,
  X,
  User,
  Phone,
  Stethoscope,
  Sparkles,
  Car,
} from "lucide-react"
import { toast } from "sonner"
import {
  googleApi,
  bookingApi,
  appointmentApi,
  spaBookingApi,
  carBookingApi,
  type Booking,
  type CalendarEvent,
  type Appointment,
  type SpaBooking,
  type CarBooking,
} from "@/lib/api"

type BookingSource = "google" | "booking" | "clinic" | "spa" | "car"

interface CalendarItem {
  id: string
  title: string
  startTime: string
  endTime: string
  source: BookingSource
  status?: string
  customerName?: string
  customerPhone?: string
  notes?: string
  doctorName?: string
  serviceName?: string
  therapistName?: string
  carName?: string
  channelType?: string
  channelName?: string
  originalData?: Booking | Appointment | SpaBooking | CarBooking | CalendarEvent
}

const SOURCE_COLORS: Record<BookingSource, string> = {
  clinic: "#3B82F6",
  spa: "#8B5CF6",
  car: "#F59E0B",
  booking: "#06C755",
  google: "#6B7280",
}

const SOURCE_LABELS: Record<BookingSource, string> = {
  clinic: "คลินิก",
  spa: "สปา",
  car: "โชว์รูม",
  booking: "การจอง",
  google: "Google Calendar",
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
}

function getWeekDates(baseDate: Date): Date[] {
  const dates: Date[] = []
  const day = baseDate.getDay()
  const diff = baseDate.getDate() - day
  for (let i = 0; i < 7; i++) {
    const d = new Date(baseDate)
    d.setDate(diff + i)
    dates.push(d)
  }
  return dates
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

const HOURS = Array.from({ length: 12 }, (_, i) => i + 7) // 07:00 - 18:00

const CHANNEL_COLORS: Record<string, string> = {
  line: "#06C755",
  facebook: "#1877F2",
  instagram: "#E4405F",
  whatsapp: "#25D366",
  telegram: "#0088CC",
}

export default function BookingsPage() {
  const [googleStatus, setGoogleStatus] = React.useState<{ connected: boolean; googleEmail?: string } | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = React.useState(true)
  const [currentDate, setCurrentDate] = React.useState(new Date())
  const [calendarItems, setCalendarItems] = React.useState<CalendarItem[]>([])
  const [isLoadingEvents, setIsLoadingEvents] = React.useState(false)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [selectedItem, setSelectedItem] = React.useState<CalendarItem | null>(null)
  const [isCreating, setIsCreating] = React.useState(false)

  // Create form
  const [newTitle, setNewTitle] = React.useState("")
  const [newDescription, setNewDescription] = React.useState("")
  const [newCustomerName, setNewCustomerName] = React.useState("")
  const [newCustomerPhone, setNewCustomerPhone] = React.useState("")
  const [newDate, setNewDate] = React.useState("")
  const [newStartTime, setNewStartTime] = React.useState("09:00")
  const [newEndTime, setNewEndTime] = React.useState("10:00")
  const [newChannelType, setNewChannelType] = React.useState("")

  // Check Google connection on mount
  React.useEffect(() => {
    checkGoogleStatus()
  }, [])

  // Load events when date changes or on mount
  React.useEffect(() => {
    loadAllEvents()
  }, [currentDate, googleStatus?.connected])

  const checkGoogleStatus = async () => {
    setIsLoadingStatus(true)
    const res = await googleApi.getStatus()
    if (res.data) {
      setGoogleStatus(res.data)
    }
    setIsLoadingStatus(false)
  }

  const handleConnectGoogle = async () => {
    const res = await googleApi.getAuthURL()
    if (res.data?.url) {
      window.location.href = res.data.url
    } else {
      toast.error("ไม่สามารถเชื่อมต่อ Google Calendar ได้")
    }
  }

  const handleDisconnectGoogle = async () => {
    const res = await googleApi.disconnect()
    if (!res.error) {
      setGoogleStatus({ connected: false })
      toast.success("ยกเลิกการเชื่อมต่อ Google Calendar แล้ว")
    }
  }

  const loadAllEvents = async () => {
    setIsLoadingEvents(true)
    const weekDates = getWeekDates(currentDate)
    const startDateStr = toDateStr(weekDates[0])
    const endDateStr = toDateStr(weekDates[6])
    const startISO = weekDates[0].toISOString()
    const endISO = new Date(weekDates[6].getTime() + 24 * 60 * 60 * 1000).toISOString()

    const items: CalendarItem[] = []

    // Fetch all sources in parallel
    const promises: Promise<void>[] = []

    // Google Calendar events + generic bookings (only if connected)
    if (googleStatus?.connected) {
      promises.push(
        Promise.all([
          bookingApi.getCalendarEvents(startISO, endISO),
          bookingApi.list(startISO, endISO),
        ]).then(([eventsRes, bookingsRes]) => {
          const gcEvents = eventsRes.data?.events || []
          const gcBookings = bookingsRes.data?.bookings || []
          const bookingEventIds = new Set(gcBookings.map(b => b.googleEventId))
          for (const event of gcEvents) {
            const matchingBooking = gcBookings.find(b => b.googleEventId === event.id)
            if (matchingBooking) {
              items.push({
                id: `booking-${matchingBooking.id}`,
                title: event.title || matchingBooking.title || "การจอง",
                startTime: event.startTime,
                endTime: event.endTime,
                source: "booking",
                status: matchingBooking.status,
                customerName: matchingBooking.customerName,
                customerPhone: matchingBooking.customerPhone,
                channelType: matchingBooking.channelType,
                channelName: matchingBooking.channelName,
                notes: matchingBooking.description,
                originalData: matchingBooking,
              })
            } else {
              items.push({
                id: `google-${event.id}`,
                title: event.title || "Google Calendar",
                startTime: event.startTime,
                endTime: event.endTime,
                source: "google",
                originalData: event,
              })
            }
          }
        })
      )
    }

    // Clinic appointments
    promises.push(
      appointmentApi.listByDateRange(startDateStr, endDateStr).then(res => {
        const appts = res.data || []
        for (const a of appts) {
          items.push({
            id: `clinic-${a.id}`,
            title: a.patientName || a.serviceName || "นัดหมายคลินิก",
            startTime: a.startTime,
            endTime: a.endTime,
            source: "clinic",
            status: a.status,
            customerName: a.patientName,
            doctorName: a.doctorName,
            serviceName: a.serviceName,
            notes: a.notes,
            originalData: a,
          })
        }
      })
    )

    // Spa bookings
    promises.push(
      spaBookingApi.listByDateRange(startDateStr, endDateStr).then(res => {
        const spas = res.data || []
        for (const s of spas) {
          items.push({
            id: `spa-${s.id}`,
            title: s.customerName || s.serviceName || "นัดหมายสปา",
            startTime: s.startTime,
            endTime: s.endTime,
            source: "spa",
            status: s.status,
            customerName: s.customerName,
            customerPhone: s.customerPhone,
            serviceName: s.serviceName,
            therapistName: s.therapistName,
            notes: s.notes,
            originalData: s,
          })
        }
      })
    )

    // Car bookings
    promises.push(
      carBookingApi.list().then(res => {
        const cars = res.data || []
        for (const c of cars) {
          if (!c.pickupDate) continue
          const pickupDate = new Date(c.pickupDate)
          const pickupDateStr = toDateStr(pickupDate)
          if (pickupDateStr >= startDateStr && pickupDateStr <= endDateStr) {
            const endTime = new Date(pickupDate.getTime() + 60 * 60 * 1000).toISOString()
            items.push({
              id: `car-${c.id}`,
              title: c.carName || c.customerName || "จองรถ",
              startTime: c.pickupDate,
              endTime,
              source: "car",
              status: c.status,
              customerName: c.customerName,
              carName: c.carName,
              notes: c.notes,
              originalData: c,
            })
          }
        }
      })
    )

    await Promise.all(promises)
    setCalendarItems(items)
    setIsLoadingEvents(false)
  }

  const handlePrevWeek = () => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() - 7)
    setCurrentDate(d)
  }

  const handleNextWeek = () => {
    const d = new Date(currentDate)
    d.setDate(d.getDate() + 7)
    setCurrentDate(d)
  }

  const handleToday = () => setCurrentDate(new Date())

  const handleCreateBooking = async () => {
    if (!newTitle || !newDate || !newStartTime || !newEndTime) {
      toast.error("กรุณากรอกข้อมูลให้ครบ")
      return
    }

    setIsCreating(true)
    const startTime = new Date(`${newDate}T${newStartTime}:00+07:00`).toISOString()
    const endTime = new Date(`${newDate}T${newEndTime}:00+07:00`).toISOString()

    const res = await bookingApi.create({
      title: newTitle,
      description: newDescription,
      customerName: newCustomerName,
      customerPhone: newCustomerPhone,
      startTime,
      endTime,
      channelType: newChannelType,
    })

    if (!res.error) {
      toast.success("สร้างการจองสำเร็จ")
      setShowCreateDialog(false)
      resetForm()
      loadAllEvents()
    } else {
      toast.error("สร้างการจองไม่สำเร็จ: " + res.error)
    }
    setIsCreating(false)
  }

  const handleCancelBooking = async (id: string) => {
    const res = await bookingApi.cancel(id)
    if (!res.error) {
      toast.success("ยกเลิกการจองสำเร็จ")
      setSelectedItem(null)
      loadAllEvents()
    } else {
      toast.error("ยกเลิกการจองไม่สำเร็จ")
    }
  }

  const resetForm = () => {
    setNewTitle("")
    setNewDescription("")
    setNewCustomerName("")
    setNewCustomerPhone("")
    setNewDate("")
    setNewStartTime("09:00")
    setNewEndTime("10:00")
    setNewChannelType("")
  }

  const weekDates = getWeekDates(currentDate)
  const today = new Date()

  // Map calendar items to grid positions
  const getItemsForDayHour = (date: Date, hour: number) => {
    return calendarItems.filter(item => {
      const itemStart = new Date(item.startTime)
      return isSameDay(itemStart, date) && itemStart.getHours() === hour
    })
  }

  const getItemColor = (item: CalendarItem): string => {
    if (item.source === "booking" && item.channelType) {
      return CHANNEL_COLORS[item.channelType] || SOURCE_COLORS.booking
    }
    return SOURCE_COLORS[item.source]
  }

  const getSourceIcon = (source: BookingSource) => {
    switch (source) {
      case "clinic": return <Stethoscope className="h-3 w-3" />
      case "spa": return <Sparkles className="h-3 w-3" />
      case "car": return <Car className="h-3 w-3" />
      default: return <CalendarDays className="h-3 w-3" />
    }
  }

  if (isLoadingStatus) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CalendarDays className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-xl font-bold">การจอง</h1>
              <p className="text-sm text-muted-foreground">รวมนัดหมายทั้งหมด: คลินิก, สปา, โชว์รูม และ Google Calendar</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {googleStatus?.connected ? (
              <>
                <Badge variant="outline" className="gap-1 text-green-600 border-green-200 bg-green-50">
                  <Link2 className="h-3 w-3" />
                  {googleStatus.googleEmail}
                </Badge>
                <Button variant="outline" size="sm" onClick={handleDisconnectGoogle}>
                  <Link2Off className="h-4 w-4 mr-1" />
                  ยกเลิกเชื่อมต่อ
                </Button>
              </>
            ) : (
              <Button variant="outline" onClick={handleConnectGoogle}>
                <Link2 className="h-4 w-4 mr-2" />
                เชื่อมต่อ Google Calendar
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Calendar Navigation */}
        <div className="flex items-center justify-between px-6 py-3 border-b bg-muted/30">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handlePrevWeek}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleToday}>
              วันนี้
            </Button>
            <Button variant="outline" size="icon" onClick={handleNextWeek}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium ml-2">
              {formatDate(weekDates[0])} - {formatDate(weekDates[6])}
            </span>
            {isLoadingEvents && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground ml-2" />}
          </div>
          <Button onClick={() => { resetForm(); setShowCreateDialog(true) }}>
            <Plus className="h-4 w-4 mr-1" />
            สร้างการจอง
          </Button>
        </div>

        {/* Calendar Grid */}
        <div className="flex-1 overflow-auto">
          <div className="min-w-[800px]">
            {/* Day headers */}
            <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b sticky top-0 bg-background z-10">
              <div className="p-2 text-xs text-muted-foreground" />
              {weekDates.map((date, i) => {
                const isToday = isSameDay(date, today)
                const dayNames = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."]
                return (
                  <div key={i} className={`p-2 text-center border-l ${isToday ? "bg-primary/5" : ""}`}>
                    <div className="text-xs text-muted-foreground">{dayNames[date.getDay()]}</div>
                    <div className={`text-lg font-semibold ${isToday ? "text-primary" : ""}`}>
                      {date.getDate()}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Time slots */}
            {HOURS.map((hour) => (
              <div key={hour} className="grid grid-cols-[60px_repeat(7,1fr)] border-b min-h-[60px]">
                <div className="p-1 text-xs text-muted-foreground text-right pr-2 pt-1">
                  {String(hour).padStart(2, "0")}:00
                </div>
                {weekDates.map((date, dayIdx) => {
                  const dayItems = getItemsForDayHour(date, hour)
                  const isToday = isSameDay(date, today)
                  return (
                    <div
                      key={dayIdx}
                      className={`border-l p-0.5 relative overflow-hidden min-w-0 ${isToday ? "bg-primary/5" : ""} hover:bg-muted/50 cursor-pointer`}
                      onClick={() => {
                        if (dayItems.length === 0) {
                          const dateStr = toDateStr(date)
                          resetForm()
                          setNewDate(dateStr)
                          setNewStartTime(`${String(hour).padStart(2, "0")}:00`)
                          setNewEndTime(`${String(hour + 1).padStart(2, "0")}:00`)
                          setShowCreateDialog(true)
                        }
                      }}
                    >
                      {dayItems.map((item) => (
                        <div
                          key={item.id}
                          className="rounded px-1.5 py-0.5 text-xs text-white cursor-pointer mb-0.5 flex items-center gap-1 overflow-hidden max-w-full"
                          style={{ backgroundColor: getItemColor(item) }}
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedItem(item)
                          }}
                        >
                          <span className="flex-shrink-0">{getSourceIcon(item.source)}</span>
                          <span className="truncate">{item.title}</span>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="border-t px-6 py-2 flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
          <span className="font-medium">ประเภท:</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SOURCE_COLORS.clinic }} /> คลินิก</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SOURCE_COLORS.spa }} /> สปา</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SOURCE_COLORS.car }} /> โชว์รูม</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SOURCE_COLORS.booking }} /> การจอง</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: SOURCE_COLORS.google }} /> Google</span>
          <span className="ml-2 font-medium">ช่องทาง:</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: CHANNEL_COLORS.line }} /> LINE</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: CHANNEL_COLORS.facebook }} /> Facebook</span>
        </div>
      </div>

      {/* Create Booking Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>สร้างการจองใหม่</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>หัวข้อ *</Label>
              <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="เช่น นัดประชุม, นัดส่งของ" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>ชื่อลูกค้า</Label>
                <Input value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="ชื่อ" />
              </div>
              <div>
                <Label>เบอร์โทร</Label>
                <Input value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="0xx-xxx-xxxx" />
              </div>
            </div>
            <div>
              <Label>วันที่ *</Label>
              <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>เวลาเริ่ม *</Label>
                <Input type="time" value={newStartTime} onChange={(e) => setNewStartTime(e.target.value)} />
              </div>
              <div>
                <Label>เวลาสิ้นสุด *</Label>
                <Input type="time" value={newEndTime} onChange={(e) => setNewEndTime(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>ช่องทาง</Label>
              <Select value={newChannelType} onValueChange={setNewChannelType}>
                <SelectTrigger>
                  <SelectValue placeholder="เลือกช่องทาง" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="line">LINE</SelectItem>
                  <SelectItem value="facebook">Facebook</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="telegram">Telegram</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>หมายเหตุ</Label>
              <Textarea value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="รายละเอียดเพิ่มเติม" rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
              <Button onClick={handleCreateBooking} disabled={isCreating}>
                {isCreating && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                สร้างการจอง
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Event Detail Dialog */}
      <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedItem && getSourceIcon(selectedItem.source)}
              {selectedItem?.title}
            </DialogTitle>
          </DialogHeader>
          {selectedItem && (
            <div className="space-y-3">
              <Badge style={{ backgroundColor: getItemColor(selectedItem), color: "white" }}>
                {SOURCE_LABELS[selectedItem.source]}
              </Badge>
              {selectedItem.status && (
                <Badge variant="outline" className="ml-1">{selectedItem.status}</Badge>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>
                  {formatTime(selectedItem.startTime)} - {formatTime(selectedItem.endTime)}
                </span>
              </div>
              {selectedItem.customerName && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedItem.customerName}</span>
                </div>
              )}
              {selectedItem.customerPhone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedItem.customerPhone}</span>
                </div>
              )}
              {selectedItem.doctorName && (
                <div className="flex items-center gap-2 text-sm">
                  <Stethoscope className="h-4 w-4 text-muted-foreground" />
                  <span>แพทย์: {selectedItem.doctorName}</span>
                </div>
              )}
              {selectedItem.serviceName && (
                <div className="text-sm text-muted-foreground">บริการ: {selectedItem.serviceName}</div>
              )}
              {selectedItem.therapistName && (
                <div className="text-sm text-muted-foreground">นักบำบัด: {selectedItem.therapistName}</div>
              )}
              {selectedItem.carName && (
                <div className="flex items-center gap-2 text-sm">
                  <Car className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedItem.carName}</span>
                </div>
              )}
              {selectedItem.channelType && (
                <Badge variant="outline" style={{ borderColor: CHANNEL_COLORS[selectedItem.channelType] || "#6B7280", color: CHANNEL_COLORS[selectedItem.channelType] || "#6B7280" }}>
                  {selectedItem.channelType.toUpperCase()}
                  {selectedItem.channelName ? ` - ${selectedItem.channelName}` : ""}
                </Badge>
              )}
              {selectedItem.notes && (
                <p className="text-sm text-muted-foreground">{selectedItem.notes}</p>
              )}
              {selectedItem.source === "booking" && selectedItem.status === "confirmed" && selectedItem.originalData && "id" in selectedItem.originalData && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full"
                  onClick={() => handleCancelBooking((selectedItem.originalData as Booking).id)}
                >
                  <X className="h-4 w-4 mr-1" />
                  ยกเลิกการจอง
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
