"use client"

import * as React from "react"
import { Loader2, User, Phone, Calendar, Clock, Star, ChevronDown, ChevronUp, Plus, Sparkles, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  spaBookingApi, spaPackageApi,
  type SpaBooking, type SpaMemberPackage,
} from "@/lib/api"
import { type Conversation } from "@/store/inbox.store"
import Link from "next/link"

interface SpaCustomerPanelProps {
  conversation: Conversation
}

const statusMap: Record<string, string> = {
  booked: "จองแล้ว", confirmed: "ยืนยัน", arrived: "มาถึง",
  in_service: "กำลังให้บริการ", completed: "เสร็จสิ้น", paid: "ชำระแล้ว",
  cancelled: "ยกเลิก", no_show: "ไม่มา",
}

export function SpaCustomerPanel({ conversation }: SpaCustomerPanelProps) {
  const [bookings, setBookings] = React.useState<SpaBooking[]>([])
  const [packages, setPackages] = React.useState<SpaMemberPackage[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showBookings, setShowBookings] = React.useState(true)
  const [showPackages, setShowPackages] = React.useState(false)

  const fetchData = async () => {
    setIsLoading(true)
    const [bRes, pRes] = await Promise.all([
      spaBookingApi.list(undefined, conversation.id),
      spaPackageApi.list(),
    ])
    if (bRes.data) setBookings(bRes.data)
    // Filter packages by conversation customer name match (best effort)
    if (pRes.data) {
      const customerName = conversation.customName || conversation.customerName || ""
      if (customerName) {
        setPackages(pRes.data.filter(p => p.conversationId === conversation.id || p.customerName.toLowerCase().includes(customerName.toLowerCase())))
      }
    }
    setIsLoading(false)
  }

  React.useEffect(() => {
    fetchData()
  }, [conversation.id])

  const formatDate = (d: string) => { try { return new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) } catch { return "-" } }
  const formatTime = (t: string) => { try { return new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) } catch { return "-" } }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center border-l bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col border-l bg-background">
      <div className="border-b px-4 py-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Sparkles className="h-4 w-4" />ข้อมูลสปา
        </h3>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Customer Name */}
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{conversation.customName || conversation.customerName || "ลูกค้า"}</span>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2">
            <Link href="/spa-bookings" className="flex-1">
              <Button variant="outline" size="sm" className="w-full text-xs">
                <Plus className="h-3 w-3 mr-1" />จองคิว
              </Button>
            </Link>
          </div>

          {/* Bookings Section */}
          <div className="rounded-lg border">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowBookings(!showBookings)}
            >
              <span className="flex items-center gap-2 text-xs">
                <Calendar className="h-3.5 w-3.5" />การจอง ({bookings.length})
              </span>
              {showBookings ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showBookings && (
              <div className="border-t px-3 py-2 space-y-2">
                {bookings.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-1">ไม่มีการจอง</p>
                ) : (
                  bookings.slice(0, 8).map((b) => (
                    <div key={b.id} className="text-xs border-b last:border-0 pb-1.5 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{b.bookingDate ? formatDate(b.startTime) : formatDate(b.startTime)}</span>
                        <Badge variant="outline" className="text-[10px] h-4">{statusMap[b.status] || b.status}</Badge>
                      </div>
                      <p className="text-muted-foreground">
                        <Clock className="h-3 w-3 inline mr-0.5" />{formatTime(b.startTime)} - {formatTime(b.endTime)}
                      </p>
                      {b.serviceName && <p className="text-muted-foreground">{b.serviceName}</p>}
                      {b.therapistName && <p className="text-muted-foreground">เทอราปิสต์: {b.therapistName}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Packages Section */}
          <div className="rounded-lg border">
            <button
              className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
              onClick={() => setShowPackages(!showPackages)}
            >
              <span className="flex items-center gap-2 text-xs">
                <CreditCard className="h-3.5 w-3.5" />แพ็คเกจ ({packages.length})
              </span>
              {showPackages ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
            {showPackages && (
              <div className="border-t px-3 py-2 space-y-2">
                {packages.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-1">ไม่มีแพ็คเกจ</p>
                ) : (
                  packages.slice(0, 5).map((p) => (
                    <div key={p.id} className="text-xs border-b last:border-0 pb-1.5 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">{p.packageName}</span>
                        <Badge variant={p.status === "active" ? "default" : "secondary"} className="text-[10px] h-4">
                          {p.status === "active" ? "ใช้งาน" : p.status}
                        </Badge>
                      </div>
                      {p.packageType === "sessions" ? (
                        <p className="text-muted-foreground">เหลือ {p.remainingSessions}/{p.totalSessions} ครั้ง</p>
                      ) : (
                        <p className="text-muted-foreground">เหลือ {p.remainingCredits.toLocaleString()}/{p.totalCredits.toLocaleString()} บาท</p>
                      )}
                      {p.expiresAt && <p className="text-muted-foreground">หมดอายุ: {formatDate(p.expiresAt)}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Link to full pages */}
          <div className="space-y-2">
            <Link href="/spa-bookings">
              <Button variant="outline" size="sm" className="w-full text-xs">ดูจองคิวทั้งหมด</Button>
            </Link>
            <Link href="/spa-memberships">
              <Button variant="outline" size="sm" className="w-full text-xs">ดูแพ็คเกจทั้งหมด</Button>
            </Link>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
