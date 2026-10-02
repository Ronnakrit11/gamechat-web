"use client"

import * as React from "react"
import { Plus, CalendarDays, Check, X, KeyRound, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { carBookingApi, carApi, carCustomerApi, type CarBooking, type Car, type CarCustomer } from "@/lib/api"
import { thb, dateShort } from "@/lib/car-format"
import { CarPage, ConfirmDialog, EmptyState, Field, FilterTabs, StatusPill, CardGridSkeleton, accentBtn, type Tone } from "@/components/car/kit"

const statusMap: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "รอดำเนินการ", tone: "amber" },
  confirmed: { label: "ยืนยันแล้ว", tone: "blue" },
  completed: { label: "เสร็จสิ้น", tone: "green" },
  cancelled: { label: "ยกเลิก", tone: "red" },
}
const emptyForm = { carId: "", customerId: "", deposit: "", totalPrice: "", notes: "" }

export default function CarBookingsPage() {
  const [bookings, setBookings] = React.useState<CarBooking[]>([])
  const [cars, setCars] = React.useState<Car[]>([])
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [cancelling, setCancelling] = React.useState<CarBooking | null>(null)
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => {
    setIsLoading(true)
    const [bRes, cRes, cuRes] = await Promise.all([carBookingApi.list(), carApi.list({ status: "available" }), carCustomerApi.list()])
    if (bRes.data) setBookings(bRes.data)
    if (cRes.data) setCars(cRes.data)
    if (cuRes.data) setCustomers(cuRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setForm(emptyForm); setShowDialog(true) }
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

  const counts = bookings.reduce<Record<string, number>>((m, b) => (m[b.status] = (m[b.status] || 0) + 1, m), {})
  const shown = filterStatus === "all" ? bookings : bookings.filter(b => b.status === filterStatus)
  const dep = parseFloat(form.deposit) || 0
  const tot = parseFloat(form.totalPrice) || 0
  const open = bookings.filter(b => b.status === "pending" || b.status === "confirmed")
  const openDeposit = open.reduce((s, b) => s + b.deposit, 0)

  return (
    <CarPage
      crumb="จองรถ"
      kicker={isLoading ? "การจอง" : `ค้างอยู่ ${open.length} · มัดจำรวม ${thb(openDeposit)}`}
      title="จองรถ"
      subtitle="ติดตามใบจองตั้งแต่รับมัดจำจนส่งมอบรถ"
      actions={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> จองรถ</Button>}
    >
      <FilterTabs value={filterStatus} onChange={setFilterStatus} options={[
        { value: "all", label: "ทั้งหมด", count: bookings.length },
        ...Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.label, count: counts[k] || 0, tone: v.tone })),
      ]} />

      {isLoading ? <CardGridSkeleton count={4} className="xl:grid-cols-2" /> : shown.length === 0 ? (
        <EmptyState icon={<CalendarDays />} title="ไม่มีรายการจอง" hint={bookings.length ? "ไม่มีใบจองในสถานะนี้" : "สร้างใบจองใบแรกเมื่อลูกค้าวางมัดจำ"}
          action={!bookings.length && <Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> จองรถ</Button>} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {shown.map((b, i) => {
            const st = statusMap[b.status] || { label: b.status, tone: "slate" as Tone }
            const paid = b.totalPrice > 0 ? Math.min((b.deposit / b.totalPrice) * 100, 100) : 0
            return (
              <article key={b.id} data-tone={st.tone} style={{ ["--i" as string]: Math.min(i, 10) }}
                className="car-card car-rise relative flex flex-col overflow-hidden sm:flex-row">
                {/* ticket stub */}
                <div className="car-tone-bg flex shrink-0 items-center justify-between gap-2 px-4 py-2 text-[color:var(--car-accent-ink)] sm:w-28 sm:flex-col sm:justify-center sm:py-4" style={{ color: "#fff" }}>
                  <CalendarDays className="size-5 opacity-80" />
                  <span className="car-mono text-[11px] font-semibold tracking-wider sm:[writing-mode:vertical-rl] sm:rotate-180">{b.bookingNumber}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:border-l-2 sm:border-dashed" style={{ borderColor: "var(--car-line)" }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="car-display truncate text-lg font-semibold leading-tight">{b.carName || "ไม่ระบุรถ"}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-sm" style={{ color: "var(--car-muted)" }}><User className="size-3.5" />{b.customerName || "ไม่ระบุลูกค้า"}</p>
                    </div>
                    <StatusPill tone={st.tone}>{st.label}</StatusPill>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between text-xs" style={{ color: "var(--car-muted)" }}>
                      <span>มัดจำ <b className="car-mono text-sm" style={{ color: "var(--car-ink)" }}>{thb(b.deposit)}</b></span>
                      <span>ราคารวม <b className="car-mono text-sm" style={{ color: "var(--car-ink)" }}>{thb(b.totalPrice)}</b></span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: "var(--car-line)" }} role="meter" aria-valuenow={Math.round(paid)} aria-valuemin={0} aria-valuemax={100} aria-label="สัดส่วนมัดจำ">
                      <div className="car-tone-bg car-grow h-full rounded-full" style={{ width: `${paid}%` }} />
                    </div>
                    <p className="mt-1 text-[11px]" style={{ color: "var(--car-muted)" }}>คงเหลือ <span className="car-mono">{thb(Math.max(b.totalPrice - b.deposit, 0))}</span> · จองเมื่อ {dateShort(b.createdAt)}</p>
                  </div>
                  {(b.status === "pending" || b.status === "confirmed") && (
                    <div className="mt-auto flex flex-wrap justify-end gap-2 border-t pt-3" style={{ borderColor: "var(--car-line-soft)" }}>
                      {b.status === "pending" && <>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setCancelling(b)}><X className="size-4" /> ยกเลิก</Button>
                        <Button size="sm" className="rounded-full" onClick={() => handleStatusChange(b.id, "confirmed")}><Check className="size-4" /> ยืนยันการจอง</Button>
                      </>}
                      {b.status === "confirmed" && <>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setCancelling(b)}><X className="size-4" /> ยกเลิก</Button>
                        <Button size="sm" className={accentBtn + " h-8 px-4"} onClick={() => handleStatusChange(b.id, "completed")}><KeyRound className="size-4" /> ส่งมอบรถแล้ว</Button>
                      </>}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="car-body">
          <DialogHeader><DialogTitle className="car-display text-xl">จองรถ</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="รถ" required>
              <Select value={form.carId || "none"} onValueChange={handleCarSelect}>
                <SelectTrigger className="w-full"><SelectValue placeholder="เลือกรถ" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกรถ</SelectItem>
                  {cars.map(c => <SelectItem key={c.id} value={c.id}>{c.brand} {c.model} ({c.year}) — {c.licensePlate || "ไม่มีทะเบียน"}</SelectItem>)}
                </SelectContent>
              </Select>
              {cars.length === 0 && <p className="text-xs text-destructive">ไม่มีรถสถานะ “พร้อมขาย” ให้จอง</p>}
            </Field>
            <Field label="ลูกค้า" required>
              <Select value={form.customerId || "none"} onValueChange={v => setForm({ ...form, customerId: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="เลือกลูกค้า" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกลูกค้า</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName} {c.phone ? `(${c.phone})` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="มัดจำ (บาท)"><Input type="number" value={form.deposit} onChange={e => setForm({ ...form, deposit: e.target.value })} /></Field>
              <Field label="ราคารวม (บาท)"><Input type="number" value={form.totalPrice} onChange={e => setForm({ ...form, totalPrice: e.target.value })} /></Field>
            </div>
            {tot > 0 && (
              <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm" style={{ background: "var(--car-line-soft)" }}>
                <span style={{ color: "var(--car-muted)" }}>ยอดคงเหลือที่ต้องชำระ</span>
                <b className={`car-mono ${dep > tot ? "text-destructive" : ""}`}>{thb(tot - dep)}</b>
              </div>
            )}
            <Field label="หมายเหตุ"><Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSave}>จองรถ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!cancelling} onOpenChange={o => !o && setCancelling(null)} confirmLabel="ยกเลิกการจอง"
        title={`ยกเลิกใบจอง ${cancelling?.bookingNumber ?? ""} ?`} description="สถานะจะถูกเปลี่ยนเป็น “ยกเลิก”"
        onConfirm={async () => { if (cancelling) await handleStatusChange(cancelling.id, "cancelled") }} />
    </CarPage>
  )
}
