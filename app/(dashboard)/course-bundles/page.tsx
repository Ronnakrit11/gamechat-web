"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Package, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  courseBundleApi, clinicServiceApi, clinicBookingApi,
  type CourseBundle, type CourseBundleItem, type BookingItem,
} from "@/lib/api"
import { BookingSlotFields, emptySlotFields, saveSlotFields, slotFieldsFromItem, type SlotFieldsValue } from "@/components/booking-slot-fields"

interface ClinicServiceOption { id: string; name: string; price: number; doctorFee: number; doctorFeeType: string }

export default function CourseBundlesPage() {
  const [bundles, setBundles] = React.useState<CourseBundle[]>([])
  const [services, setServices] = React.useState<ClinicServiceOption[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CourseBundle | null>(null)
  const [bookingItems, setBookingItems] = React.useState<Record<string, BookingItem>>({})
  const [slotFields, setSlotFields] = React.useState<SlotFieldsValue>(emptySlotFields)

  const [form, setForm] = React.useState({
    name: "", description: "", originalPrice: "", sellingPrice: "", validityDays: "365",
    items: [] as { serviceId: string; sessions: string; doctorFeePerSession: string; doctorFeeType: string }[],
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [bRes, sRes, iRes] = await Promise.all([
      courseBundleApi.list(),
      clinicServiceApi.list(),
      clinicBookingApi.listItems(),
    ])
    if (iRes.data) setBookingItems(Object.fromEntries(iRes.data.filter((i) => i.type === "bundle").map((i) => [i.id, i])))
    if (bRes.data) setBundles(bRes.data)
    if (sRes.data) setServices(sRes.data as unknown as ClinicServiceOption[])
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const resetForm = () => {
    setForm({ name: "", description: "", originalPrice: "", sellingPrice: "", validityDays: "365", items: [] })
    setEditing(null)
    setSlotFields(emptySlotFields)
  }

  const handleCreate = () => { resetForm(); setShowDialog(true) }

  const handleEdit = (b: CourseBundle) => {
    setEditing(b)
    setSlotFields(slotFieldsFromItem(bookingItems[b.id]))
    setForm({
      name: b.name, description: b.description,
      originalPrice: b.originalPrice.toString(), sellingPrice: b.sellingPrice.toString(),
      validityDays: b.validityDays.toString(),
      items: (b.items || []).map(i => ({
        serviceId: i.serviceId, sessions: i.sessions.toString(),
        doctorFeePerSession: i.doctorFeePerSession.toString(), doctorFeeType: i.doctorFeeType || "fixed",
      })),
    })
    setShowDialog(true)
  }

  const addItem = () => {
    setForm({ ...form, items: [...form.items, { serviceId: "", sessions: "1", doctorFeePerSession: "0", doctorFeeType: "fixed" }] })
  }

  const removeItem = (idx: number) => {
    const items = [...form.items]
    items.splice(idx, 1)
    setForm({ ...form, items })
  }

  const updateItem = (idx: number, field: string, value: string) => {
    const items = [...form.items]
    items[idx] = { ...items[idx], [field]: value }

    // Auto-fill doctor fee from service
    if (field === "serviceId") {
      const svc = services.find(s => s.id === value)
      if (svc) {
        items[idx].doctorFeePerSession = svc.doctorFee.toString()
        items[idx].doctorFeeType = svc.doctorFeeType || "fixed"
      }
    }
    setForm({ ...form, items })
  }

  const calcTotalSessions = () => form.items.reduce((s, i) => s + (parseInt(i.sessions) || 0), 0)
  const calcTotalDoctorFee = () => form.items.reduce((s, i) => s + ((parseFloat(i.doctorFeePerSession) || 0) * (parseInt(i.sessions) || 0)), 0)

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อคอร์ส"); return }
    if (form.items.length === 0) { toast.error("กรุณาเพิ่มรายการบริการ"); return }

    const data = {
      name: form.name, description: form.description,
      originalPrice: parseFloat(form.originalPrice) || 0,
      sellingPrice: parseFloat(form.sellingPrice) || 0,
      totalSessions: calcTotalSessions(),
      validityDays: parseInt(form.validityDays) || 365,
      isActive: editing ? editing.isActive : true,
      items: form.items.map((i, idx) => ({
        serviceId: i.serviceId, sessions: parseInt(i.sessions) || 1,
        doctorFeePerSession: parseFloat(i.doctorFeePerSession) || 0,
        doctorFeeType: i.doctorFeeType || "fixed", sortOrder: idx,
      })),
    }

    if (editing) {
      const res = await courseBundleApi.update(editing.id, data)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      const cfg = await saveSlotFields("bundle", editing.id, slotFields, 60)
      if (cfg.error) toast.error("บันทึกค่าคิว/มัดจำไม่สำเร็จ: " + cfg.error)
      else toast.success("แก้ไขคอร์สสำเร็จ")
    } else {
      const res = await courseBundleApi.create(data)
      if (res.error) { toast.error("สร้างไม่สำเร็จ"); return }
      const cfg = res.data?.id ? await saveSlotFields("bundle", res.data.id, slotFields, 60) : null
      if (cfg?.error) toast.error("บันทึกค่าคิว/มัดจำไม่สำเร็จ: " + cfg.error)
      else toast.success("สร้างคอร์สสำเร็จ")
    }
    setShowDialog(false); resetForm(); fetchData()
  }

  const handleToggleActive = async (b: CourseBundle, isActive: boolean) => {
    // Optimistic: flip the card now, roll back if the server refuses
    setBundles((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive } : x)))
    const res = await courseBundleApi.setActive(b.id, isActive)
    if (res.error) {
      setBundles((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive: b.isActive } : x)))
      toast.error("เปลี่ยนสถานะไม่สำเร็จ")
      return
    }
    toast.success(isActive ? `เปิดขาย "${b.name}" แล้ว` : `ปิดขาย "${b.name}" แล้ว`)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบคอร์สนี้?")) return
    await courseBundleApi.delete(id)
    toast.success("ลบสำเร็จ"); fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>คอร์ส / Bundle</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">คอร์ส / Bundle</h1>
            <p className="text-muted-foreground">จัดการแพ็กเกจบริการและค่ามือหมอ</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> สร้างคอร์ส</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : bundles.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีคอร์ส กดปุ่ม &quot;สร้างคอร์ส&quot; เพื่อเริ่มต้น</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {bundles.map((b) => {
              const totalDrFee = (b.items || []).reduce((s, i) => s + i.doctorFeePerSession * i.sessions, 0)
              return (
                <Card key={b.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{b.name}</CardTitle>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(b)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(b.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </div>
                    {b.description && <p className="text-xs text-muted-foreground">{b.description}</p>}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">ราคาปกติ</span>
                      <span className="line-through text-muted-foreground">{formatPrice(b.originalPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">ราคาขาย</span>
                      <span className="font-bold text-green-600 text-lg">{formatPrice(b.sellingPrice)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">จำนวนครั้ง</span>
                      <span className="font-semibold">{b.totalSessions} ครั้ง</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">ค่ามือรวม</span>
                      <span className="font-semibold text-orange-600">{formatPrice(totalDrFee)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">อายุ</span>
                      <span>{b.validityDays} วัน</span>
                    </div>
                    {b.items && b.items.length > 0 && (
                      <div className="border-t pt-2 space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground">รายการบริการ:</p>
                        {b.items.map((item) => (
                          <div key={item.id} className="flex justify-between text-xs">
                            <span>{item.serviceName} × {item.sessions}</span>
                            <span className="text-orange-600">ค่ามือ {formatPrice(item.doctorFeePerSession)}/ครั้ง</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center justify-between border-t pt-3">
                      <label htmlFor={`active-${b.id}`} className="flex cursor-pointer items-center gap-2 text-sm">
                        <Badge variant={b.isActive ? "default" : "secondary"}>{b.isActive ? "เปิดขาย" : "ปิดขาย"}</Badge>
                        <span className="text-xs text-muted-foreground">{b.isActive ? "แสดงใน dropdown ขายคอร์ส" : "ไม่แสดงตอนขายคอร์ส"}</span>
                      </label>
                      <Switch id={`active-${b.id}`} checked={b.isActive} onCheckedChange={(v) => handleToggleActive(b, v)} />
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขคอร์ส" : "สร้างคอร์สใหม่"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>ชื่อคอร์ส *</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น คอร์สหน้าใส" />
              </div>
              <div className="col-span-2">
                <Label>รายละเอียด</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
              </div>
              <div>
                <Label>ราคาปกติ (บาท)</Label>
                <Input type="number" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: e.target.value })} placeholder="0" />
              </div>
              <div>
                <Label>ราคาขาย (บาท)</Label>
                <Input type="number" value={form.sellingPrice} onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })} placeholder="0" />
              </div>
              <div>
                <Label>อายุคอร์ส (วัน)</Label>
                <Input type="number" value={form.validityDays} onChange={(e) => setForm({ ...form, validityDays: e.target.value })} placeholder="365" />
              </div>
              <div className="flex items-end">
                <div className="text-sm text-muted-foreground">
                  รวม {calcTotalSessions()} ครั้ง · ค่ามือรวม {formatPrice(calcTotalDoctorFee())}
                </div>
              </div>
            </div>

            <BookingSlotFields type="bundle" value={slotFields} onChange={setSlotFields} />

            <div className="border rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">รายการบริการในคอร์ส</Label>
                <Button size="sm" variant="outline" onClick={addItem}><Plus className="h-4 w-4 mr-1" /> เพิ่มบริการ</Button>
              </div>

              {form.items.length === 0 ? (
                <p className="text-center py-4 text-muted-foreground text-sm">ยังไม่มีรายการ กดปุ่ม &quot;เพิ่มบริการ&quot;</p>
              ) : form.items.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end border-b pb-2">
                  <div className="col-span-4">
                    <Label className="text-xs">บริการ</Label>
                    <Select value={item.serviceId || "none"} onValueChange={(v) => updateItem(idx, "serviceId", v)}>
                      <SelectTrigger className="text-xs"><SelectValue placeholder="เลือก" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">เลือกบริการ</SelectItem>
                        {services.map(s => <SelectItem key={s.id} value={s.id}>{s.name} ({formatPrice(s.price)})</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">จำนวนครั้ง</Label>
                    <Input type="number" value={item.sessions} onChange={(e) => updateItem(idx, "sessions", e.target.value)} className="text-xs" />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">ค่ามือ/ครั้ง</Label>
                    <Input type="number" value={item.doctorFeePerSession} onChange={(e) => updateItem(idx, "doctorFeePerSession", e.target.value)} className="text-xs" />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">ประเภท</Label>
                    <Select value={item.doctorFeeType} onValueChange={(v) => updateItem(idx, "doctorFeeType", v)}>
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">บาท</SelectItem>
                        <SelectItem value="percent">%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2 flex justify-end">
                    <Button variant="ghost" size="icon" onClick={() => removeItem(idx)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "สร้างคอร์ส"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
