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
import { CalendarDays, Clock, Loader2, Check } from "lucide-react"
import { toast } from "sonner"
import { bookingApi, googleApi, type FreeSlot } from "@/lib/api"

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

export function ChatBookingDialog({
  open,
  onOpenChange,
  conversationId,
  customerName,
  platform,
  channelName,
  onBookingCreated,
}: ChatBookingDialogProps) {
  const [isConnected, setIsConnected] = React.useState<boolean | null>(null)
  const [selectedDate, setSelectedDate] = React.useState("")
  const [slots, setSlots] = React.useState<FreeSlot[]>([])
  const [isLoadingSlots, setIsLoadingSlots] = React.useState(false)
  const [selectedSlot, setSelectedSlot] = React.useState<FreeSlot | null>(null)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      checkConnection()
      setSelectedDate("")
      setSlots([])
      setSelectedSlot(null)
      setTitle("")
      setDescription("")
    }
  }, [open])

  React.useEffect(() => {
    if (selectedDate && isConnected) {
      loadSlots(selectedDate)
    }
  }, [selectedDate])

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
    if (!selectedSlot || !title) {
      toast.error("กรุณาเลือก slot และกรอกหัวข้อ")
      return
    }

    setIsCreating(true)
    const res = await bookingApi.create({
      title,
      description,
      customerName,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
      channelType: platform,
      channelName,
      conversationId,
    })

    if (!res.error) {
      toast.success("สร้างการจองสำเร็จ")
      const dateStr = new Date(selectedSlot.startTime).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
      const timeStr = formatSlotTime(selectedSlot.startTime)
      const msg = `[BOOKING:${title}:${dateStr}:${timeStr}:confirmed]`
      onBookingCreated?.(msg)
      onOpenChange(false)
    } else {
      toast.error("สร้างการจองไม่สำเร็จ: " + res.error)
    }
    setIsCreating(false)
  }

  // Default date to today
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

            {/* Booking details */}
            {selectedSlot && (
              <>
                <div>
                  <Label>หัวข้อ *</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="เช่น นัดส่งของ, นัดประชุม"
                  />
                </div>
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
                  ยืนยันการจอง
                </Button>
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
