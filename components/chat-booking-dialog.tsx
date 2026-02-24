"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { CalendarDays, Clock, Loader2, Check, Stethoscope, Sparkles, Car } from "lucide-react"
import { toast } from "sonner"
import {
  bookingApi,
  googleApi,
  appointmentApi,
  spaBookingApi,
  carBookingApi,
  doctorApi,
  clinicServiceApi,
  clinicApi,
  therapistApi,
  spaServiceApi,
  spaBranchApi,
  carApi,
  type FreeSlot,
  type Doctor,
  type ClinicService,
  type Clinic,
  type Therapist,
  type SpaService,
  type SpaBranch,
  type Car as CarType,
} from "@/lib/api"

type BookingType = "clinic" | "spa" | "showroom"

interface ChatBookingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversationId: string
  customerName: string
  platform: string
  channelName: string
  onBookingCreated?: (message: string) => void
}

function formatSlotTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
}

const bookingTypes: { value: BookingType; label: string; icon: React.ReactNode }[] = [
  { value: "clinic", label: "คลินิก", icon: <Stethoscope className="h-4 w-4" /> },
  { value: "spa", label: "สปา", icon: <Sparkles className="h-4 w-4" /> },
  { value: "showroom", label: "โชว์รูม", icon: <Car className="h-4 w-4" /> },
]

export function ChatBookingDialog({
  open,
  onOpenChange,
  conversationId,
  customerName,
  platform,
  channelName,
  onBookingCreated,
}: ChatBookingDialogProps) {
  const [bookingType, setBookingType] = React.useState<BookingType>("clinic")
  const [isConnected, setIsConnected] = React.useState<boolean | null>(null)
  const [selectedDate, setSelectedDate] = React.useState("")
  const [slots, setSlots] = React.useState<FreeSlot[]>([])
  const [isLoadingSlots, setIsLoadingSlots] = React.useState(false)
  const [selectedSlot, setSelectedSlot] = React.useState<FreeSlot | null>(null)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  // Clinic-specific
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [clinicServices, setClinicServices] = React.useState<ClinicService[]>([])
  const [clinics, setClinics] = React.useState<Clinic[]>([])
  const [selectedDoctor, setSelectedDoctor] = React.useState("")
  const [selectedService, setSelectedService] = React.useState("")
  const [selectedClinic, setSelectedClinic] = React.useState("")

  // Spa-specific
  const [therapists, setTherapists] = React.useState<Therapist[]>([])
  const [spaServices, setSpaServices] = React.useState<SpaService[]>([])
  const [spaBranches, setSpaBranches] = React.useState<SpaBranch[]>([])
  const [selectedTherapist, setSelectedTherapist] = React.useState("")
  const [selectedSpaService, setSelectedSpaService] = React.useState("")
  const [selectedBranch, setSelectedBranch] = React.useState("")

  // Showroom-specific
  const [cars, setCars] = React.useState<CarType[]>([])
  const [selectedCar, setSelectedCar] = React.useState("")

  React.useEffect(() => {
    if (open) {
      checkConnection()
      resetForm()
    }
  }, [open])

  React.useEffect(() => {
    if (open) {
      loadTypeData()
    }
  }, [bookingType, open])

  React.useEffect(() => {
    if (selectedDate && isConnected) {
      loadSlots(selectedDate)
    }
  }, [selectedDate])

  const resetForm = () => {
    setSelectedDate("")
    setSlots([])
    setSelectedSlot(null)
    setTitle("")
    setDescription("")
    setSelectedDoctor("")
    setSelectedService("")
    setSelectedClinic("")
    setSelectedTherapist("")
    setSelectedSpaService("")
    setSelectedBranch("")
    setSelectedCar("")
  }

  const loadTypeData = async () => {
    if (!open) return
    if (bookingType === "clinic") {
      const [docRes, svcRes, clinicRes] = await Promise.all([
        doctorApi.list(),
        clinicServiceApi.list(),
        clinicApi.list(),
      ])
      if (docRes.data) setDoctors(docRes.data)
      if (svcRes.data) setClinicServices(svcRes.data)
      if (clinicRes.data) setClinics(clinicRes.data)
    } else if (bookingType === "spa") {
      const [therRes, svcRes, branchRes] = await Promise.all([
        therapistApi.list(),
        spaServiceApi.list(),
        spaBranchApi.list(),
      ])
      if (therRes.data) setTherapists(therRes.data)
      if (svcRes.data) setSpaServices(svcRes.data)
      if (branchRes.data) setSpaBranches((branchRes.data as any)?.data || branchRes.data || [])
    } else if (bookingType === "showroom") {
      const carRes = await carApi.list({ status: "available" })
      if (carRes.data) setCars(carRes.data)
    }
  }

  const checkConnection = async () => {
    const res = await googleApi.getStatus()
    setIsConnected(res.data?.connected || false)
  }

  const loadSlots = async (date: string) => {
    setIsLoadingSlots(true)
    setSelectedSlot(null)
    const res = await bookingApi.getFreeSlots(date)
    if (res.data?.slots) {
      setSlots(res.data.slots)
    } else {
      setSlots([])
    }
    setIsLoadingSlots(false)
  }

  const handleCreate = async () => {
    if (!selectedSlot) {
      toast.error("กรุณาเลือกช่วงเวลา")
      return
    }

    setIsCreating(true)
    let success = false
    let bookingLabel = ""

    if (bookingType === "clinic") {
      if (!title) {
        toast.error("กรุณากรอกหัวข้อ")
        setIsCreating(false)
        return
      }
      // Create appointment
      const res = await appointmentApi.create({
        clinicId: selectedClinic || undefined,
        doctorId: selectedDoctor || undefined,
        serviceId: selectedService || undefined,
        conversationId,
        appointmentDate: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        notes: description,
        status: "confirmed",
      } as any)
      success = !res.error
      if (res.error) toast.error("สร้างนัดหมายคลินิกไม่สำเร็จ: " + res.error)
      bookingLabel = "คลินิก"

      // Also create Google Calendar booking
      await bookingApi.create({
        title: `[คลินิก] ${title}`,
        description,
        customerName,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        channelType: platform,
        channelName,
        conversationId,
      })
    } else if (bookingType === "spa") {
      if (!selectedSpaService) {
        toast.error("กรุณาเลือกบริการสปา")
        setIsCreating(false)
        return
      }
      const res = await spaBookingApi.create({
        branchId: selectedBranch || undefined,
        customerName,
        conversationId,
        serviceId: selectedSpaService,
        therapistId: selectedTherapist || undefined,
        bookingDate: selectedDate,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        notes: description,
        status: "confirmed",
      })
      success = !res.error
      if (res.error) toast.error("สร้างนัดหมายสปาไม่สำเร็จ: " + res.error)
      bookingLabel = "สปา"

      const svcName = spaServices.find(s => s.id === selectedSpaService)?.name || "สปา"
      await bookingApi.create({
        title: `[สปา] ${svcName} - ${customerName}`,
        description,
        customerName,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        channelType: platform,
        channelName,
        conversationId,
      })
    } else if (bookingType === "showroom") {
      if (!selectedCar) {
        toast.error("กรุณาเลือกรถ")
        setIsCreating(false)
        return
      }
      const car = cars.find(c => c.id === selectedCar)
      const res = await carBookingApi.create({
        carId: selectedCar,
        customerName,
        notes: description,
        pickupDate: selectedSlot.startTime,
        status: "pending",
      })
      success = !res.error
      if (res.error) toast.error("สร้างการจองโชว์รูมไม่สำเร็จ: " + res.error)
      bookingLabel = "โชว์รูม"

      const carLabel = car ? `${car.brand} ${car.model}` : "รถ"
      await bookingApi.create({
        title: `[โชว์รูม] จอง ${carLabel} - ${customerName}`,
        description,
        customerName,
        startTime: selectedSlot.startTime,
        endTime: selectedSlot.endTime,
        channelType: platform,
        channelName,
        conversationId,
      })
    }

    if (success) {
      toast.success("สร้างการจองสำเร็จ")
      const dateStr = new Date(selectedSlot.startTime).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
      const timeStr = formatSlotTime(selectedSlot.startTime)
      const typeLabel = bookingTypes.find(t => t.value === bookingType)?.label || ""
      const displayTitle = bookingType === "clinic" ? title : bookingType === "spa" ? (spaServices.find(s => s.id === selectedSpaService)?.name || "สปา") : (cars.find(c => c.id === selectedCar) ? `${cars.find(c => c.id === selectedCar)!.brand} ${cars.find(c => c.id === selectedCar)!.model}` : "โชว์รูม")
      const msg = `[BOOKING:${typeLabel} - ${displayTitle}:${dateStr}:${timeStr}:confirmed]`
      onBookingCreated?.(msg)
      onOpenChange(false)
    }
    setIsCreating(false)
  }

  const todayStr = new Date().toISOString().split("T")[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            การจอง
          </DialogTitle>
        </DialogHeader>

        {isConnected === false && (
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground mb-2">ยังไม่ได้เชื่อมต่อ Google Calendar</p>
            <p className="text-xs text-muted-foreground">ไปที่เมนู การจอง เพื่อเชื่อมต่อ</p>
          </div>
        )}

        {isConnected && (
          <div className="space-y-4">
            {/* Customer info */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>ลูกค้า: <strong className="text-foreground">{customerName}</strong></span>
              <Badge variant="outline" className="text-xs">{platform}</Badge>
            </div>

            {/* Booking type selector */}
            <div>
              <Label className="mb-2 block">ประเภทการจอง</Label>
              <div className="grid grid-cols-3 gap-2">
                {bookingTypes.map((type) => (
                  <Button
                    key={type.value}
                    variant={bookingType === type.value ? "default" : "outline"}
                    size="sm"
                    className="text-xs gap-1"
                    onClick={() => {
                      setBookingType(type.value)
                      resetForm()
                    }}
                  >
                    {type.icon}
                    {type.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Type-specific fields */}
            {bookingType === "clinic" && (
              <div className="space-y-3">
                {clinics.length > 0 && (
                  <div>
                    <Label>คลินิก</Label>
                    <Select value={selectedClinic} onValueChange={setSelectedClinic}>
                      <SelectTrigger><SelectValue placeholder="เลือกคลินิก" /></SelectTrigger>
                      <SelectContent>
                        {clinics.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {doctors.length > 0 && (
                  <div>
                    <Label>แพทย์</Label>
                    <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                      <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                      <SelectContent>
                        {doctors.map(d => (
                          <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                {clinicServices.length > 0 && (
                  <div>
                    <Label>บริการ</Label>
                    <Select value={selectedService} onValueChange={setSelectedService}>
                      <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                      <SelectContent>
                        {clinicServices.map(s => (
                          <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div>
                  <Label>หัวข้อ *</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น ตรวจสุขภาพ, ฉีดฟิลเลอร์"
                  />
                </div>
              </div>
            )}

            {bookingType === "spa" && (
              <div className="space-y-3">
                {spaBranches.length > 0 && (
                  <div>
                    <Label>สาขา</Label>
                    <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                      <SelectTrigger><SelectValue placeholder="เลือกสาขา" /></SelectTrigger>
                      <SelectContent>
                        {spaBranches.map(b => (
                          <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div>
                  <Label>บริการสปา *</Label>
                  <Select value={selectedSpaService} onValueChange={setSelectedSpaService}>
                    <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                    <SelectContent>
                      {spaServices.map(s => (
                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {therapists.length > 0 && (
                  <div>
                    <Label>นักบำบัด</Label>
                    <Select value={selectedTherapist} onValueChange={setSelectedTherapist}>
                      <SelectTrigger><SelectValue placeholder="เลือกนักบำบัด" /></SelectTrigger>
                      <SelectContent>
                        {therapists.map(t => (
                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}

            {bookingType === "showroom" && (
              <div className="space-y-3">
                <div>
                  <Label>เลือกรถ *</Label>
                  <Select value={selectedCar} onValueChange={setSelectedCar}>
                    <SelectTrigger><SelectValue placeholder="เลือกรถ" /></SelectTrigger>
                    <SelectContent>
                      {cars.map(c => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.brand} {c.model} ({c.year}) - {c.color} {c.licensePlate && `[${c.licensePlate}]`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Date picker */}
            <div>
              <Label>เลือกวันที่</Label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={todayStr}
              />
            </div>

            {/* Free slots */}
            {selectedDate && (
              <div>
                <Label className="mb-2 block">เลือกช่วงเวลาว่าง</Label>
                {isLoadingSlots ? (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : slots.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">ไม่มีช่วงเวลาว่างในวันนี้</p>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {slots.map((slot, i) => {
                      const isSelected = selectedSlot?.startTime === slot.startTime
                      return (
                        <Button
                          key={i}
                          variant={isSelected ? "default" : "outline"}
                          size="sm"
                          className="text-xs"
                          onClick={() => setSelectedSlot(slot)}
                        >
                          <Clock className="h-3 w-3 mr-1" />
                          {formatSlotTime(slot.startTime)}
                          {isSelected && <Check className="h-3 w-3 ml-1" />}
                        </Button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Notes */}
            {selectedSlot && (
              <>
                <div>
                  <Label>หมายเหตุ</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="รายละเอียดเพิ่มเติม"
                    rows={2}
                  />
                </div>
                <Button onClick={handleCreate} disabled={isCreating} className="w-full">
                  {isCreating && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  ยืนยันการจอง{bookingTypes.find(t => t.value === bookingType)?.label}
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
