"use client"

import * as React from "react"
import { ImagePlus, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  bankAccountApi, courseBundleApi, coursePurchaseApi, financeApi, financeCategoryApi,
  inboxApi, patientApi, paymentApi,
  type BankAccount, type CourseBundle, type FinanceCategory, type Patient,
} from "@/lib/api"
import { PAYMENT_CHANNELS, PAYMENT_METHODS, PAYMENT_SOURCES } from "@/lib/payment-methods"

export interface RecordPaymentDefaults {
  customerName?: string
  patientId?: string
  channel?: string
  notes?: string
}

interface RecordPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaults?: RecordPaymentDefaults
  onSaved?: () => void
}

type Mode = "income" | "expense"

const EMPTY = {
  source: "course",
  customerName: "",
  patientId: "",
  bundleId: "",
  amount: "",
  method: "transfer",
  bankAccountId: "",
  channel: "walk_in",
  notes: "",
  categoryId: "",
}

/**
 * The one place staff record money: a customer transferred (in chat or at the
 * counter), or the clinic paid something out. Everything lands in the ERP ledger
 * so /erp-dashboard, daily settlement and /clinic show the same numbers.
 */
export function RecordPaymentDialog({ open, onOpenChange, defaults, onSaved }: RecordPaymentDialogProps) {
  const [mode, setMode] = React.useState<Mode>("income")
  const [form, setForm] = React.useState(EMPTY)
  const [slipUrl, setSlipUrl] = React.useState("")
  const [isUploading, setIsUploading] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  const [patients, setPatients] = React.useState<Patient[]>([])
  const [bundles, setBundles] = React.useState<CourseBundle[]>([])
  const [banks, setBanks] = React.useState<BankAccount[]>([])
  const [expenseCategories, setExpenseCategories] = React.useState<FinanceCategory[]>([])

  // Parents pass an inline object; read it through a ref so a parent re-render
  // (e.g. a new chat message) doesn't reset the form while staff are typing.
  const defaultsRef = React.useRef(defaults)
  defaultsRef.current = defaults

  React.useEffect(() => {
    if (!open) return
    const defaults = defaultsRef.current
    setMode("income")
    setSlipUrl("")
    setForm({
      ...EMPTY,
      customerName: defaults?.customerName ?? "",
      patientId: defaults?.patientId ?? "",
      channel: defaults?.channel ?? "walk_in",
      notes: defaults?.notes ?? "",
      // A known patient most often means a course/treatment payment
      source: "course",
    })
    Promise.all([
      patientApi.list(),
      courseBundleApi.list(),
      bankAccountApi.list(),
      financeCategoryApi.list("expense"),
    ]).then(([p, b, ba, c]) => {
      if (p.data) setPatients(p.data)
      if (b.data) setBundles(b.data.filter((x) => x.isActive))
      if (ba.data) setBanks(ba.data)
      if (c.data) setExpenseCategories(c.data)
    })
  }, [open])

  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }))

  const handleBundle = (bundleId: string) => {
    const b = bundles.find((x) => x.id === bundleId)
    set({ bundleId, amount: b ? String(b.sellingPrice) : form.amount })
  }

  const handleSlip = async (file?: File) => {
    if (!file) return
    setIsUploading(true)
    const res = await inboxApi.uploadImage(file)
    setIsUploading(false)
    if (res.data?.url) setSlipUrl(res.data.url)
    else toast.error("อัปโหลดสลิปไม่สำเร็จ")
  }

  const handleSave = async () => {
    const amount = parseFloat(form.amount)
    if (!amount || amount <= 0) { toast.error("กรุณากรอกจำนวนเงิน"); return }
    const bankAccountId = form.method === "cash" ? "" : form.bankAccountId

    setIsSaving(true)
    let error: string | undefined
    if (mode === "expense") {
      if (!form.notes.trim()) { toast.error("กรุณาระบุรายละเอียดรายจ่าย"); setIsSaving(false); return }
      const res = await financeApi.create({
        type: "expense",
        categoryId: form.categoryId || undefined,
        bankAccountId: bankAccountId || undefined,
        description: form.notes.trim(),
        amount,
        paymentMethod: form.method,
        transactionDate: new Date().toISOString().split("T")[0],
      })
      error = res.error
    } else if (form.source === "course") {
      const bundle = bundles.find((b) => b.id === form.bundleId)
      if (!form.patientId || !bundle) { toast.error("กรุณาเลือกลูกค้าและคอร์ส"); setIsSaving(false); return }
      const res = await coursePurchaseApi.create({
        bundleId: bundle.id,
        patientId: form.patientId,
        pricePaid: amount,
        totalSessions: bundle.totalSessions,
        notes: form.notes,
        paymentMethod: form.method,
        bankAccountId: bankAccountId || undefined,
        channel: form.channel,
        slipUrl: slipUrl || undefined,
      })
      error = res.error
    } else {
      const patient = patients.find((p) => p.id === form.patientId)
      const customerName = patient ? `${patient.firstName} ${patient.lastName}`.trim() : form.customerName
      const res = await paymentApi.create({
        customerName,
        amount,
        paymentMethod: form.method,
        bankAccountId: bankAccountId || undefined,
        source: form.source,
        channel: form.channel,
        slipUrl: slipUrl || undefined,
        notes: form.notes,
      })
      error = res.error
    }
    setIsSaving(false)

    if (error) { toast.error("บันทึกไม่สำเร็จ: " + error); return }
    toast.success(mode === "expense" ? "บันทึกรายจ่ายแล้ว" : "บันทึกรับเงินแล้ว")
    onOpenChange(false)
    onSaved?.()
  }

  const isCourse = mode === "income" && form.source === "course"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "income" ? "บันทึกรับเงิน" : "บันทึกจ่ายเงิน"}</DialogTitle>
          <DialogDescription>
            {mode === "income"
              ? "ลูกค้าโอน/จ่ายเงินมาแล้ว บันทึกที่นี่ที่เดียว ยอดจะเข้าภาพรวมการเงินและสรุปยอดรายวันทันที"
              : "บันทึกเงินที่คลินิกจ่ายออก (ค่ามือหมอให้จ่ายจากหน้า สรุปค่ามือหมอ)"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant={mode === "income" ? "default" : "outline"} onClick={() => setMode("income")}>รับเงิน</Button>
          <Button type="button" variant={mode === "expense" ? "default" : "outline"} onClick={() => setMode("expense")}>จ่ายเงิน</Button>
        </div>

        <div className="space-y-4 py-2">
          {mode === "income" && (
            <div className="space-y-2">
              <Label>เป็นเงินค่าอะไร</Label>
              <Select value={form.source} onValueChange={(v) => set({ source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              {form.source === "treatment" && (
                <p className="text-xs text-amber-600">
                  ค่าหัตถการใน visit ระบบบันทึกให้เองตอนกด "ปิด Visit &amp; รับเงิน" ใช้ช่องนี้เฉพาะเงินที่ไม่ผ่าน visit
                </p>
              )}
            </div>
          )}

          {mode === "income" && (
            <div className="space-y-2">
              <Label>ลูกค้า{isCourse && " *"}</Label>
              <Select value={form.patientId || "none"} onValueChange={(v) => set({ patientId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="เลือกลูกค้า / คนไข้" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{isCourse ? "เลือกลูกค้า" : "ไม่ระบุ (พิมพ์ชื่อเอง)"}</SelectItem>
                  {patients.map((p) => <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
              {!isCourse && !form.patientId && (
                <Input placeholder="ชื่อลูกค้า" value={form.customerName} onChange={(e) => set({ customerName: e.target.value })} />
              )}
            </div>
          )}

          {isCourse && (
            <div className="space-y-2">
              <Label>คอร์ส *</Label>
              <Select value={form.bundleId || "none"} onValueChange={(v) => handleBundle(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="เลือกคอร์ส" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกคอร์ส</SelectItem>
                  {bundles.map((b) => <SelectItem key={b.id} value={b.id}>{b.name} ({b.totalSessions} ครั้ง)</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {mode === "expense" && (
            <div className="space-y-2">
              <Label>หมวดรายจ่าย</Label>
              <Select value={form.categoryId || "none"} onValueChange={(v) => set({ categoryId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {expenseCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>จำนวนเงิน (บาท) *</Label>
            <Input type="number" inputMode="decimal" value={form.amount} onChange={(e) => set({ amount: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>วิธีชำระ</Label>
              <Select value={form.method} onValueChange={(v) => set({ method: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {form.method !== "cash" && (
              <div className="space-y-2">
                <Label>{mode === "income" ? "เข้าบัญชี" : "จ่ายจากบัญชี"}</Label>
                <Select value={form.bankAccountId || "none"} onValueChange={(v) => set({ bankAccountId: v === "none" ? "" : v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุ</SelectItem>
                    {banks.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {mode === "income" && (
            <div className="space-y-2">
              <Label>ลูกค้าติดต่อมาทาง</Label>
              <Select value={form.channel} onValueChange={(v) => set({ channel: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_CHANNELS.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {mode === "income" && (
            <div className="space-y-2">
              <Label>สลิปโอนเงิน</Label>
              {slipUrl ? (
                <div className="relative w-32">
                  <img src={slipUrl} alt="สลิป" className="w-32 rounded border" />
                  <Button type="button" size="icon" variant="destructive" className="absolute -right-2 -top-2 h-6 w-6" onClick={() => setSlipUrl("")}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ) : (
                <Button asChild type="button" variant="outline" size="sm" disabled={isUploading}>
                  <label className="cursor-pointer">
                    <ImagePlus className="h-4 w-4 mr-1" />{isUploading ? "กำลังอัปโหลด..." : "แนบสลิป"}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { handleSlip(e.target.files?.[0]); e.target.value = "" }} />
                  </label>
                </Button>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>{mode === "expense" ? "รายละเอียด *" : "หมายเหตุ"}</Label>
            <Textarea rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>ยกเลิก</Button>
          <Button onClick={handleSave} disabled={isSaving || isUploading}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
