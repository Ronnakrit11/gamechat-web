"use client"

import * as React from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { carBookingApi, carApi, carCustomerApi, type CarBooking, type Car, type CarCustomer } from "@/lib/api"

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: "รอดำเนินการ", color: "bg-yellow-100 text-yellow-700" },
  confirmed: { label: "ยืนยันแล้ว", color: "bg-blue-100 text-blue-700" },
  completed: { label: "เสร็จสิ้น", color: "bg-green-100 text-green-700" },
  cancelled: { label: "ยกเลิก", color: "bg-red-100 text-red-700" },
}

export default function CarBookingsPage() {
  const [bookings, setBookings] = React.useState<CarBooking[]>([])
  const [cars, setCars] = React.useState<Car[]>([])
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [form, setForm] = React.useState({ carId: "", customerId: "", deposit: "", totalPrice: "", notes: "" })

  const fetchData = async () => {
    setIsLoading(true)
    const [bRes, cRes, cuRes] = await Promise.all([
      carBookingApi.list({ status: filterStatus !== "all" ? filterStatus : undefined }),
      carApi.list({ status: "available" }),
      carCustomerApi.list(),
    ])
    if (bRes.data) setBookings(bRes.data)
    if (cRes.data) setCars(cRes.data)
    if (cuRes.data) setCustomers(cuRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [filterStatus])

  const handleCreate = () => { setForm({ carId: "", customerId: "", deposit: "", totalPrice: "", notes: "" }); setShowDialog(true) }

  const handleCarSelect = (carId: string) => {
    const c = cars.find(x => x.id === carId)
    setForm({ ...form, carId, totalPrice: c ? c.sellingPrice.toString() : form.totalPrice })
  }

  const handleSave = async () => {
    if (!form.carId || form.carId === "none") { toast.error("กรุณาเลือกรถ"); return }
    if (!form.customerId || form.customerId === "none") { toast.error("กรุณาเลือกลูกค้า"); return }
    const res = await carBookingApi.create({ carId: form.carId, customerId: form.customerId, deposit: parseFloat(form.deposit) || 0, totalPrice: parseFloat(form.totalPrice) || 0, notes: form.notes })
    if (res.error) { toast.error(res.error); return }
    toast.success("จองรถสำเร็จ")
    setShowDialog(false); fetchData()
  }

  const handleStatusChange = async (id: string, status: string) => {
    await carBookingApi.updateStatus(id, status)
    toast.success("อัปเดตสถานะสำเร็จ"); fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatDate = (d: string | null) => {
    if (!d) return "-"
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" }) } catch { return d }
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>จองรถ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">จองรถ</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> จองรถ</Button>
        </div>
        <div className="flex gap-2">
          <Button variant={filterStatus === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("all")}>ทั้งหมด</Button>
          {Object.entries(statusMap).map(([k, v]) => <Button key={k} variant={filterStatus === k ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(k)}>{v.label}</Button>)}
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : bookings.length === 0 ? <div className="text-center py-12 text-muted-foreground">ไม่มีรายการจอง</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className="text-left p-3">เลขที่</th><th className="text-left p-3">รถ</th><th className="text-left p-3">ลูกค้า</th><th className="text-right p-3">มัดจำ</th><th className="text-right p-3">ราคา</th><th className="text-center p-3">สถานะ</th><th className="text-left p-3">วันที่</th><th className="text-right p-3">จัดการ</th></tr></thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-mono text-xs">{b.bookingNumber}</td>
                    <td className="p-3 font-medium">{b.carName || "-"}</td>
                    <td className="p-3">{b.customerName || "-"}</td>
                    <td className="p-3 text-right">{formatPrice(b.deposit)}</td>
                    <td className="p-3 text-right font-bold">{formatPrice(b.totalPrice)}</td>
                    <td className="p-3 text-center"><Badge className={statusMap[b.status]?.color || ""}>{statusMap[b.status]?.label || b.status}</Badge></td>
                    <td className="p-3 text-xs text-muted-foreground">{formatDate(b.createdAt)}</td>
                    <td className="p-3 text-right">
                      {b.status === "pending" && <>
                        <Button variant="outline" size="sm" className="mr-1" onClick={() => handleStatusChange(b.id, "confirmed")}>ยืนยัน</Button>
                        <Button variant="outline" size="sm" onClick={() => handleStatusChange(b.id, "cancelled")}>ยกเลิก</Button>
                      </>}
                      {b.status === "confirmed" && <Button variant="default" size="sm" onClick={() => handleStatusChange(b.id, "completed")}>ส่งมอบแล้ว</Button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>จองรถ</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>รถ *</Label>
              <Select value={form.carId || "none"} onValueChange={handleCarSelect}>
                <SelectTrigger><SelectValue placeholder="เลือกรถ" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกรถ</SelectItem>
                  {cars.map(c => <SelectItem key={c.id} value={c.id}>{c.brand} {c.model} ({c.year}) — {c.licensePlate || "ไม่มีทะเบียน"}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>ลูกค้า *</Label>
              <Select value={form.customerId || "none"} onValueChange={v => setForm({ ...form, customerId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกลูกค้า" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกลูกค้า</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName} {c.phone ? `(${c.phone})` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>มัดจำ (บาท)</Label><Input type="number" value={form.deposit} onChange={e => setForm({ ...form, deposit: e.target.value })} /></div>
              <div><Label>ราคารวม (บาท)</Label><Input type="number" value={form.totalPrice} onChange={e => setForm({ ...form, totalPrice: e.target.value })} /></div>
            </div>
            <div><Label>หมายเหตุ</Label><Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>จองรถ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
