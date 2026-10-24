"use client"

import * as React from "react"
import { CalendarCheck, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { inboxApi, clinicBookingApi, type BookingSettings, type SlotReservation } from "@/lib/api"

// Slip2Go receiver account types: "01" + BOT bank code for banks; 02001 / 04000 are from the Slip2Go guide.
const RECEIVER_ACCOUNT_TYPES = [
  { value: "02001", label: "พร้อมเพย์ (เบอร์โทร)" },
  { value: "04000", label: "TrueMoney Wallet" },
  { value: "01004", label: "ธนาคารกสิกรไทย (KBANK)" },
  { value: "01014", label: "ธนาคารไทยพาณิชย์ (SCB)" },
  { value: "01002", label: "ธนาคารกรุงเทพ (BBL)" },
  { value: "01006", label: "ธนาคารกรุงไทย (KTB)" },
  { value: "01025", label: "ธนาคารกรุงศรีอยุธยา (BAY)" },
  { value: "01011", label: "ธนาคารทหารไทยธนชาต (TTB)" },
  { value: "01030", label: "ธนาคารออมสิน (GSB)" },
  { value: "01034", label: "ธนาคาร ธ.ก.ส. (BAAC)" },
  { value: "01033", label: "ธนาคารอาคารสงเคราะห์ (GHB)" },
  { value: "01024", label: "ธนาคารยูโอบี (UOB)" },
  { value: "01069", label: "ธนาคารเกียรตินาคินภัทร (KKP)" },
  { value: "01022", label: "ธนาคารซีไอเอ็มบี ไทย (CIMB)" },
  { value: "01067", label: "ธนาคารทิสโก้ (TISCO)" },
  { value: "01073", label: "ธนาคารแลนด์ แอนด์ เฮ้าส์ (LH)" },
]

const WEEKDAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"]

const STATUS: Record<SlotReservation["status"], { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  held: { label: "รอสลิปมัดจำ", variant: "outline" },
  confirmed: { label: "ยืนยันแล้ว", variant: "default" },
  cancelled: { label: "ยกเลิก", variant: "secondary" },
  expired: { label: "หมดเวลา", variant: "secondary" },
  paid_conflict: { label: "โอนแล้วแต่คิวเต็ม", variant: "destructive" },
}

const emptySettings: BookingSettings = {
  openTime: "09:00", closeTime: "18:00", closedWeekdays: [], slotStepMinutes: 0, advanceDays: 30, holdMinutes: 30,
  slip2goConfigured: false, slip2goBaseUrl: "", receiverAccountType: "", receiverAccountNumber: "", receiverAccountName: "", paymentInstructions: "", promptpayQrUrl: "",
}

export default function BookingSettingsPage() {
  const [form, setForm] = React.useState<BookingSettings>(emptySettings)
  const [secret, setSecret] = React.useState("")
  const [reservations, setReservations] = React.useState<SlotReservation[]>([])
  const [isSaving, setIsSaving] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)

  const load = async () => {
    const [s, r] = await Promise.all([clinicBookingApi.getSettings(), clinicBookingApi.listReservations()])
    if (s.data) setForm({ ...emptySettings, ...s.data })
    if (r.data) setReservations(r.data)
  }
  React.useEffect(() => { load() }, [])

  const toggleDay = (d: number) =>
    setForm((f) => ({ ...f, closedWeekdays: f.closedWeekdays.includes(d) ? f.closedWeekdays.filter((x) => x !== d) : [...f.closedWeekdays, d].sort() }))

  const handleSave = async () => {
    setIsSaving(true)
    const res = await clinicBookingApi.saveSettings({ ...form, slip2goSecret: secret })
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else { toast.success("บันทึกการตั้งค่าแล้ว"); setSecret(""); setForm({ ...emptySettings, ...res.data }) }
    setIsSaving(false)
  }

  const handleQrUpload = async (file?: File) => {
    if (!file) return
    setIsUploading(true)
    const res = await inboxApi.uploadImage(file)
    if (res.error || !res.data?.url) toast.error("อัพโหลด QR ไม่สำเร็จ")
    else { setForm((f) => ({ ...f, promptpayQrUrl: res.data!.url })); toast.success("อัพโหลดแล้ว กด \"บันทึกการตั้งค่า\" เพื่อใช้งาน") }
    setIsUploading(false)
  }

  const num = (v: string, fallback = 0) => parseInt(v) || fallback
  const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" })

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ตั้งค่าคิว & มัดจำ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold">ตั้งค่าคิว & มัดจำ</h1>
          <p className="text-muted-foreground">
            เวลาทำการและการตรวจสลิปมัดจำของบอทจองคิว — จำนวนคิวต่อ slot และค่ามัดจำของแต่ละบริการ/คอร์ส ตั้งได้ที่หน้า บริการ/หัตถการ และ คอร์ส/Bundle
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><CalendarCheck className="h-5 w-5" />เวลาทำการและ slot</CardTitle>
            <CardDescription>ใช้สร้าง slot ว่างให้ลูกค้าเลือก (หักคิวที่จองไว้แล้วตามจำนวนคิวต่อ slot ของแต่ละบริการ)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5"><Label>เปิด</Label><Input type="time" value={form.openTime} onChange={(e) => setForm({ ...form, openTime: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>ปิด</Label><Input type="time" value={form.closeTime} onChange={(e) => setForm({ ...form, closeTime: e.target.value })} /></div>
              <div className="space-y-1.5">
                <Label>เว้นช่วง slot (นาที)</Label>
                <Input type="number" min="0" step="5" value={form.slotStepMinutes} onChange={(e) => setForm({ ...form, slotStepMinutes: num(e.target.value) })} placeholder="0" />
                <p className="text-xs text-muted-foreground">0 = ตามเวลาของบริการ</p>
              </div>
              <div className="space-y-1.5"><Label>จองล่วงหน้าได้ (วัน)</Label><Input type="number" min="1" value={form.advanceDays} onChange={(e) => setForm({ ...form, advanceDays: num(e.target.value, 30) })} /></div>
            </div>
            <div className="space-y-2">
              <Label>วันหยุด</Label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((name, d) => (
                  <Button key={d} type="button" size="sm" variant={form.closedWeekdays.includes(d) ? "default" : "outline"} onClick={() => toggleDay(d)}>{name}</Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-5 w-5" />มัดจำและตรวจสลิป (Slip2Go)</CardTitle>
            <CardDescription>ลูกค้าส่งสลิปทาง LINE OA / Facebook / Instagram ระบบจะอ่านสลิปด้วย Slip2Go แล้วจึงยืนยันคิว</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Slip2Go Secret Key {form.slip2goConfigured && <Badge variant="default" className="ml-2">ตั้งค่าแล้ว</Badge>}</Label>
                <Input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={form.slip2goConfigured ? "เว้นว่าง = ใช้ค่าเดิม" : "วาง Secret Key จาก app.slip2go.com"} />
              </div>
              <div className="space-y-1.5">
                <Label>Slip2Go API URL (ไม่บังคับ)</Label>
                <Input value={form.slip2goBaseUrl} onChange={(e) => setForm({ ...form, slip2goBaseUrl: e.target.value })} placeholder="https://connect.slip2go.com" />
              </div>
              <div className="space-y-1.5">
                <Label>รหัสประเภทบัญชีผู้รับ</Label>
                <Select value={form.receiverAccountType || "none"} onValueChange={(v) => setForm({ ...form, receiverAccountType: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกประเภทบัญชี" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุ</SelectItem>
                    {RECEIVER_ACCOUNT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>เลขบัญชี/พร้อมเพย์ผู้รับ</Label>
                <Input value={form.receiverAccountNumber} onChange={(e) => setForm({ ...form, receiverAccountNumber: e.target.value })} placeholder="เว้นว่าง = ไม่ตรวจบัญชีผู้รับ" />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>ชื่อบัญชีผู้รับ (ภาษาไทย ไม่ต้องใส่คำนำหน้า)</Label>
                <Input value={form.receiverAccountName} onChange={(e) => setForm({ ...form, receiverAccountName: e.target.value })} placeholder="เช่น สมชาย ใจดี — แนะนำให้กรอก เพราะสลิปธนาคารมักปิดเลขบัญชีบางหลัก" />
              </div>
              <div className="space-y-1.5">
                <Label>สงวนคิวระหว่างรอสลิป (นาที)</Label>
                <Input type="number" min="5" value={form.holdMinutes} onChange={(e) => setForm({ ...form, holdMinutes: num(e.target.value, 30) })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>QR PromptPay ของคลินิก</Label>
              <div className="flex items-start gap-4">
                {form.promptpayQrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.promptpayQrUrl} alt="PromptPay QR" className="h-40 w-40 rounded-lg border object-contain bg-white" />
                ) : (
                  <div className="h-40 w-40 rounded-lg border border-dashed flex items-center justify-center text-xs text-muted-foreground text-center p-2">ยังไม่มี QR</div>
                )}
                <div className="space-y-2">
                  <Input type="file" accept="image/*" disabled={isUploading} onChange={(e) => handleQrUpload(e.target.files?.[0])} />
                  <p className="text-xs text-muted-foreground">บอทจะส่งรูป QR นี้ให้ลูกค้าพร้อมยอดมัดจำ</p>
                  {form.promptpayQrUrl && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, promptpayQrUrl: "" })}>ลบ QR</Button>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>ข้อความแจ้งวิธีโอนมัดจำ</Label>
              <Textarea rows={3} value={form.paymentInstructions} onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })} placeholder={"เช่น 🏦 กสิกรไทย 123-4-56789-0 ชื่อ คลินิก ABC\nเว้นว่าง = ใช้บัญชีธนาคารตั้งต้นของระบบ"} />
            </div>
            <p className="text-xs text-muted-foreground">ระบบตรวจ: ยอดโอน ≥ ค่ามัดจำ, สลิปไม่ซ้ำ, และบัญชีผู้รับ (ถ้ากรอก)</p>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>คิวที่จองผ่านบอท (30 วันข้างหน้า)</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>วัน/เวลา</TableHead><TableHead>ลูกค้า</TableHead><TableHead>บริการ/คอร์ส</TableHead>
                  <TableHead>ช่องทาง</TableHead><TableHead className="text-right">มัดจำ</TableHead><TableHead>สถานะ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reservations.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">ยังไม่มีการจอง</TableCell></TableRow>
                ) : reservations.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.slotDate} {fmtTime(r.startTime)}-{fmtTime(r.endTime)}</TableCell>
                    <TableCell>{r.customerName}<div className="text-xs text-muted-foreground">{r.customerPhone}</div></TableCell>
                    <TableCell>{r.itemName}</TableCell>
                    <TableCell>{r.channel}</TableCell>
                    <TableCell className="text-right">{r.depositAmount > 0 ? `${r.depositAmount.toLocaleString("th-TH")} ${r.depositPaid ? "✓" : ""}` : "-"}</TableCell>
                    <TableCell><Badge variant={STATUS[r.status]?.variant ?? "outline"}>{STATUS[r.status]?.label ?? r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
