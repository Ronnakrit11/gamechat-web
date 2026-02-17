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
} from "lucide-react"
import { toast } from "sonner"
import { googleApi, bookingApi, type Booking, type CalendarEvent } from "@/lib/api"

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
  const [events, setEvents] = React.useState<CalendarEvent[]>([])
  const [bookings, setBookings] = React.useState<Booking[]>([])
  const [isLoadingEvents, setIsLoadingEvents] = React.useState(false)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [selectedEvent, setSelectedEvent] = React.useState<CalendarEvent | Booking | null>(null)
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

  // Load events when date changes
  React.useEffect(() => {
    if (googleStatus?.connected) {
      loadEvents()
    }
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
      setEvents([])
      toast.success("ยกเลิกการเชื่อมต่อ Google Calendar แล้ว")
    }
  }

  const loadEvents = async () => {
    setIsLoadingEvents(true)
    const weekDates = getWeekDates(currentDate)
    const start = weekDates[0].toISOString()
    const end = new Date(weekDates[6].getTime() + 24 * 60 * 60 * 1000).toISOString()

    const [eventsRes, bookingsRes] = await Promise.all([
      bookingApi.getCalendarEvents(start, end),
      bookingApi.list(start, end),
    ])

    if (eventsRes.data?.events) setEvents(eventsRes.data.events)
    if (bookingsRes.data?.bookings) setBookings(bookingsRes.data.bookings)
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
      loadEvents()
    } else {
      toast.error("สร้างการจองไม่สำเร็จ: " + res.error)
    }
    setIsCreating(false)
  }

  const handleCancelBooking = async (id: string) => {
    const res = await bookingApi.cancel(id)
    if (!res.error) {
      toast.success("ยกเลิกการจองสำเร็จ")
      setSelectedEvent(null)
      loadEvents()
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

  // Map events to grid positions
  const getEventsForDayHour = (date: Date, hour: number) => {
    const dayEvents: (CalendarEvent & { booking?: Booking })[] = []
    for (const event of events) {
      const eventStart = new Date(event.startTime)
      const eventHour = eventStart.getHours()
      if (isSameDay(eventStart, date) && eventHour === hour) {
        const matchingBooking = bookings.find(b => b.googleEventId === event.id)
        dayEvents.push({ ...event, booking: matchingBooking })
      }
    }
    return dayEvents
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
              <p className="text-sm text-muted-foreground">จัดการการจองและเชื่อมต่อ Google Calendar</p>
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
              <Button onClick={handleConnectGoogle}>
                <Link2 className="h-4 w-4 mr-2" />
                เชื่อมต่อ Google Calendar
              </Button>
            )}
          </div>
        </div>
      </div>

      {!googleStatus?.connected ? (
        <div className="flex-1 flex items-center justify-center">
          <Card className="max-w-md w-full">
            <CardHeader className="text-center">
              <CalendarDays className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
              <CardTitle>เชื่อมต่อ Google Calendar</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-sm text-muted-foreground">
                เชื่อมต่อ Google Calendar เพื่อดูตารางนัดหมายและสร้างการจองที่ sync กับปฏิทินของคุณ
              </p>
              <Button onClick={handleConnectGoogle} className="w-full">
                <Link2 className="h-4 w-4 mr-2" />
                เชื่อมต่อ Google Calendar
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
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
                    const dayEvents = getEventsForDayHour(date, hour)
                    const isToday = isSameDay(date, today)
                    return (
                      <div
                        key={dayIdx}
                        className={`border-l p-0.5 relative ${isToday ? "bg-primary/5" : ""} hover:bg-muted/50 cursor-pointer`}
                        onClick={() => {
                          if (dayEvents.length === 0) {
                            const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
                            setNewDate(dateStr)
                            setNewStartTime(`${String(hour).padStart(2, "0")}:00`)
                            setNewEndTime(`${String(hour + 1).padStart(2, "0")}:00`)
                            resetForm()
                            setNewDate(dateStr)
                            setNewStartTime(`${String(hour).padStart(2, "0")}:00`)
                            setNewEndTime(`${String(hour + 1).padStart(2, "0")}:00`)
                            setShowCreateDialog(true)
                          }
                        }}
                      >
                        {dayEvents.map((event, eIdx) => {
                          const channelColor = event.booking?.channelType
                            ? CHANNEL_COLORS[event.booking.channelType] || "#6B7280"
                            : event.isBooking ? "#8B5CF6" : "#6B7280"
                          return (
                            <div
                              key={eIdx}
                              className="rounded px-1.5 py-0.5 text-xs text-white truncate cursor-pointer mb-0.5"
                              style={{ backgroundColor: channelColor }}
                              onClick={(e) => {
                                e.stopPropagation()
                                if (event.booking) {
                                  setSelectedEvent(event.booking)
                                } else {
                                  setSelectedEvent(event)
                                }
                              }}
                            >
                              {event.title}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="border-t px-6 py-2 flex items-center gap-4 text-xs text-muted-foreground">
            <span className="font-medium">สี:</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: "#06C755" }} /> LINE</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: "#1877F2" }} /> Facebook</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: "#E4405F" }} /> Instagram</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: "#8B5CF6" }} /> การจอง</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded" style={{ backgroundColor: "#6B7280" }} /> อื่นๆ</span>
          </div>
        </div>
      )}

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
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              {selectedEvent && "title" in selectedEvent ? selectedEvent.title : ""}
            </DialogTitle>
          </DialogHeader>
          {selectedEvent && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>
                  {formatTime(selectedEvent.startTime)} - {formatTime(selectedEvent.endTime)}
                </span>
              </div>
              {"customerName" in selectedEvent && selectedEvent.customerName && (
                <div className="flex items-center gap-2 text-sm">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedEvent.customerName}</span>
                </div>
              )}
              {"customerPhone" in selectedEvent && selectedEvent.customerPhone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedEvent.customerPhone}</span>
                </div>
              )}
              {"channelType" in selectedEvent && selectedEvent.channelType && (
                <Badge variant="outline" style={{ borderColor: CHANNEL_COLORS[selectedEvent.channelType] || "#6B7280", color: CHANNEL_COLORS[selectedEvent.channelType] || "#6B7280" }}>
                  {selectedEvent.channelType.toUpperCase()}
                  {"channelName" in selectedEvent && selectedEvent.channelName ? ` - ${selectedEvent.channelName}` : ""}
                </Badge>
              )}
              {"description" in selectedEvent && selectedEvent.description && (
                <p className="text-sm text-muted-foreground">{selectedEvent.description}</p>
              )}
              {"status" in selectedEvent && selectedEvent.status === "confirmed" && "id" in selectedEvent && "customerName" in selectedEvent && (
                <Button
                  variant="destructive"
                  size="sm"
                  className="w-full"
                  onClick={() => handleCancelBooking((selectedEvent as Booking).id)}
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
