"use client"

import * as React from "react"
import { Wallet, Banknote, ArrowRightLeft, CreditCard, QrCode, Lock, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { paymentApi, type DailySettlement } from "@/lib/api"

export default function ERPSettlementPage() {
  const [settlement, setSettlement] = React.useState<DailySettlement | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isClosing, setIsClosing] = React.useState(false)
  const [notes, setNotes] = React.useState("")
  const [selectedDate, setSelectedDate] = React.useState(new Date().toISOString().split("T")[0])

  const fetchData = async (date: string) => {
    setIsLoading(true)
    const res = await paymentApi.settlement(date)
    if (res.data) {
      setSettlement(res.data)
      setNotes(res.data.notes || "")
    }
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData(selectedDate) }, [selectedDate])

  const handleClose = async () => {
    if (!confirm("ต้องการปิดยอดวันนี้? หลังปิดแล้วจะไม่สามารถแก้ไขได้")) return
    setIsClosing(true)
    const res = await paymentApi.closeSettlement(selectedDate, notes)
    if (res.error) {
      toast.error("ปิดยอดไม่สำเร็จ")
    } else {
      toast.success("ปิดยอดสำเร็จ")
      if (res.data) setSettlement(res.data)
    }
    setIsClosing(false)
  }

  const changeDate = (delta: number) => {
    const d = new Date(selectedDate)
    d.setDate(d.getDate() + delta)
    setSelectedDate(d.toISOString().split("T")[0])
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatDateTH = (d: string) => {
    try {
      return new Date(d).toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    } catch { return d }
  }

  const isClosed = settlement?.status === "closed"

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>สรุปยอดรายวัน</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">สรุปยอดรายวัน</h1>
            <p className="text-muted-foreground">ปิดยอดประจำวัน แยกตามช่องทางชำระเงิน</p>
          </div>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" size="icon" onClick={() => changeDate(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="text-center">
            <p className="text-lg font-semibold">{formatDateTH(selectedDate)}</p>
            <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs text-muted-foreground bg-transparent border-none text-center cursor-pointer" />
          </div>
          <Button variant="outline" size="icon" onClick={() => changeDate(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : settlement ? (
          <>
            {/* Status */}
            <div className="flex justify-center">
              {isClosed ? (
                <Badge variant="secondary" className="text-base px-4 py-1">
                  <Lock className="h-4 w-4 mr-2" /> ปิดยอดแล้ว {settlement.closedBy ? `โดย ${settlement.closedBy}` : ""}
                </Badge>
              ) : (
                <Badge variant="outline" className="text-base px-4 py-1 border-orange-300 text-orange-600">
                  ยังไม่ปิดยอด
                </Badge>
              )}
            </div>

            {/* Grand Total */}
            <Card className="border-2 border-primary/20">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground mb-1">ยอดรวมทั้งหมด</p>
                <p className="text-4xl font-bold text-primary">{formatPrice(settlement.grandTotal)}</p>
              </CardContent>
            </Card>

            {/* Breakdown by method */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">เงินสด</CardTitle>
                  <Banknote className="h-5 w-5 text-green-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(settlement.cashTotal)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">โอนเงิน</CardTitle>
                  <ArrowRightLeft className="h-5 w-5 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(settlement.transferTotal)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">บัตรเครดิต</CardTitle>
                  <CreditCard className="h-5 w-5 text-purple-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(settlement.creditCardTotal)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">QR Code</CardTitle>
                  <QrCode className="h-5 w-5 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(settlement.qrTotal)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">อื่นๆ</CardTitle>
                  <Wallet className="h-5 w-5 text-gray-500" />
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(settlement.otherTotal)}</p>
                </CardContent>
              </Card>
            </div>

            {/* Close Settlement */}
            {!isClosed && (
              <Card>
                <CardHeader>
                  <CardTitle>ปิดยอดประจำวัน</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>หมายเหตุ</Label>
                    <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)" rows={3} />
                  </div>
                  <Button onClick={handleClose} disabled={isClosing} className="w-full" size="lg">
                    <Lock className="h-4 w-4 mr-2" />
                    {isClosing ? "กำลังปิดยอด..." : "ปิดยอดประจำวัน"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">ไม่สามารถโหลดข้อมูลได้</div>
        )}
      </div>
    </>
  )
}
