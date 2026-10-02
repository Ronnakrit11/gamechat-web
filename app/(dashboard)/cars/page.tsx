"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Car as CarIcon, LayoutGrid, Rows3, Fuel, Gauge, Settings2, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { carApi, showroomApi, type Car, type Showroom } from "@/lib/api"
import { thb, num } from "@/lib/car-format"
import { CarPage, CardGridSkeleton, ConfirmDialog, EmptyState, Field, FilterTabs, FormSection, Plate, SearchBox, StatusPill, accentBtn, type Tone } from "@/components/car/kit"

const statusMap: Record<string, { label: string; tone: Tone }> = {
  available: { label: "พร้อมขาย", tone: "green" },
  reserved: { label: "จองแล้ว", tone: "orange" },
  sold: { label: "ขายแล้ว", tone: "violet" },
  service: { label: "เข้าซ่อม", tone: "amber" },
  pending: { label: "รอตรวจ", tone: "slate" },
}
const fuelMap: Record<string, string> = { gasoline: "เบนซิน", diesel: "ดีเซล", hybrid: "ไฮบริด", electric: "ไฟฟ้า", lpg: "LPG" }
const gearMap: Record<string, string> = { auto: "ออโต้", manual: "ธรรมดา", cvt: "CVT" }
const emptyForm = { showroomId: "", brand: "", model: "", year: "", color: "", licensePlate: "", vin: "", mileage: "", engineSize: "", fuelType: "", transmission: "", costPrice: "", sellingPrice: "", status: "available", description: "", notes: "" }

export default function CarsPage() {
  const [cars, setCars] = React.useState<Car[]>([])
  const [showrooms, setShowrooms] = React.useState<Showroom[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<Car | null>(null)
  const [deleting, setDeleting] = React.useState<Car | null>(null)
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [search, setSearch] = React.useState("")
  const [view, setView] = React.useState<"grid" | "table">("grid")
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => {
    setIsLoading(true)
    const [cRes, sRes] = await Promise.all([carApi.list(), showroomApi.list()])
    if (cRes.data) setCars(cRes.data)
    if (sRes.data) setShowrooms(sRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (c: Car) => {
    setEditing(c)
    setForm({ showroomId: c.showroomId, brand: c.brand, model: c.model, year: c.year.toString(), color: c.color, licensePlate: c.licensePlate, vin: c.vin, mileage: c.mileage.toString(), engineSize: c.engineSize, fuelType: c.fuelType, transmission: c.transmission, costPrice: c.costPrice.toString(), sellingPrice: c.sellingPrice.toString(), status: c.status, description: c.description, notes: c.notes })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.brand || !form.model) { toast.error("กรุณากรอกยี่ห้อและรุ่น"); return }
    const data = { ...form, year: parseInt(form.year) || 0, mileage: parseInt(form.mileage) || 0, costPrice: parseFloat(form.costPrice) || 0, sellingPrice: parseFloat(form.sellingPrice) || 0, showroomId: form.showroomId === "none" ? "" : form.showroomId }
    if (editing) { await carApi.update(editing.id, data); toast.success("แก้ไขสำเร็จ") }
    else { await carApi.create(data); toast.success("เพิ่มรถสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async () => { if (!deleting) return; await carApi.delete(deleting.id); toast.success("ลบสำเร็จ"); fetchData() }

  const counts = React.useMemo(() => {
    const m: Record<string, number> = {}
    cars.forEach(c => { m[c.status] = (m[c.status] || 0) + 1 })
    return m
  }, [cars])

  const q = search.trim().toLowerCase()
  const shown = cars.filter(c =>
    (filterStatus === "all" || c.status === filterStatus) &&
    (!q || [c.brand, c.model, c.licensePlate, c.color, c.vin].join(" ").toLowerCase().includes(q)))

  const set = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value })

  return (
    <CarPage
      crumb="รถในสต็อก"
      kicker={isLoading ? "สต็อก" : `${cars.length} คันในระบบ`}
      title="รถในสต็อก"
      subtitle="ค้นหา กรองตามสถานะ และจัดการราคาของรถทุกคัน"
      actions={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มรถ</Button>}
    >
      <div className="flex flex-wrap items-center gap-3">
        <FilterTabs value={filterStatus} onChange={setFilterStatus} options={[
          { value: "all", label: "ทั้งหมด", count: cars.length },
          ...Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.label, count: counts[k] || 0, tone: v.tone })),
        ]} />
        <div className="ml-auto flex items-center gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="ยี่ห้อ รุ่น ทะเบียน…" className="w-56" />
          <div className="flex rounded-full border p-0.5" style={{ borderColor: "var(--car-line)" }} role="group" aria-label="มุมมอง">
            {([["grid", LayoutGrid, "การ์ด"], ["table", Rows3, "ตาราง"]] as const).map(([v, Icon, label]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={label}
                className="grid size-9 place-items-center rounded-full transition-colors"
                style={view === v ? { background: "var(--car-ink)", color: "var(--car-canvas)" } : { color: "var(--car-muted)" }}>
                <Icon className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? <CardGridSkeleton count={6} /> : shown.length === 0 ? (
        <EmptyState icon={<CarIcon />} title="ไม่พบรถ" hint={cars.length ? "ลองเปลี่ยนตัวกรองหรือคำค้นหา" : "เพิ่มรถคันแรกเข้าสต็อก"}
          action={!cars.length && <Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มรถ</Button>} />
      ) : view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c, i) => {
            const st = statusMap[c.status] || { label: c.status, tone: "slate" as Tone }
            const margin = c.sellingPrice - c.costPrice
            return (
              <article key={c.id} data-tone={st.tone} style={{ ["--i" as string]: Math.min(i, 12) }}
                className="car-card car-rise group flex flex-col overflow-hidden transition-colors hover:border-[color:var(--car-accent)]">
                <div className="relative grid h-36 place-items-center overflow-hidden" style={{ background: "var(--car-line-soft)" }}>
                  {c.imageUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={c.imageUrl} alt={`${c.brand} ${c.model}`} className="size-full object-cover" />
                    : <CarIcon className="size-16 opacity-20" strokeWidth={1.2} />}
                  <span className="car-tone-bg absolute inset-x-0 bottom-0 h-1" />
                  <StatusPill tone={st.tone} className="absolute left-3 top-3 backdrop-blur" >{st.label}</StatusPill>
                  <span className="car-mono absolute right-3 top-3 rounded-md px-2 py-0.5 text-xs font-medium" style={{ background: "var(--car-surface)" }}>{c.year || "—"}</span>
                </div>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="car-display truncate text-lg font-semibold leading-tight">{c.brand} {c.model}</h3>
                      <p className="truncate text-xs" style={{ color: "var(--car-muted)" }}>{[c.color, c.engineSize].filter(Boolean).join(" · ") || "—"}</p>
                    </div>
                    <Plate value={c.licensePlate} />
                  </div>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--car-muted)" }}>
                    <li className="flex items-center gap-1"><Gauge className="size-3.5" /><span className="car-mono">{num(c.mileage)}</span> km</li>
                    {c.fuelType && <li className="flex items-center gap-1"><Fuel className="size-3.5" />{fuelMap[c.fuelType] || c.fuelType}</li>}
                    {c.transmission && <li className="flex items-center gap-1"><Settings2 className="size-3.5" />{gearMap[c.transmission] || c.transmission}</li>}
                    {c.showroomName && <li className="flex items-center gap-1"><Building2 className="size-3.5" />{c.showroomName}</li>}
                  </ul>
                  <div className="mt-auto flex items-end justify-between border-t pt-3" style={{ borderColor: "var(--car-line-soft)" }}>
                    <div>
                      <p className="car-display car-mono text-2xl font-semibold leading-none">{thb(c.sellingPrice)}</p>
                      <p className="mt-1 text-[11px]" style={{ color: "var(--car-muted)" }}>ทุน {thb(c.costPrice)} · <span className={margin >= 0 ? "text-[color:oklch(0.55_0.14_150)]" : "text-destructive"}>{margin >= 0 ? "+" : ""}{thb(margin)}</span></p>
                    </div>
                    <div className="flex">
                      <Button variant="ghost" size="icon" className="size-8" onClick={() => handleEdit(c)} aria-label={`แก้ไข ${c.brand} ${c.model}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" onClick={() => setDeleting(c)} aria-label={`ลบ ${c.brand} ${c.model}`}><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="car-card car-rise overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="car-display text-left text-[11px] uppercase tracking-wider" style={{ color: "var(--car-muted)" }}>
                {["รถ", "ทะเบียน", "โชว์รูม", "ไมล์", "ราคาทุน", "ราคาขาย", "สถานะ", ""].map((h, i) => <th key={i} className={`px-4 py-3 font-semibold ${i >= 3 && i <= 5 ? "text-right" : ""}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map(c => {
                const st = statusMap[c.status] || { label: c.status, tone: "slate" as Tone }
                return (
                  <tr key={c.id} className="border-t transition-colors hover:bg-[var(--car-raised)]" style={{ borderColor: "var(--car-line-soft)" }}>
                    <td className="px-4 py-3"><span className="car-display font-semibold">{c.brand} {c.model}</span> <span className="car-mono text-xs" style={{ color: "var(--car-muted)" }}>{c.year}</span>{c.color && <span className="ml-1 text-xs" style={{ color: "var(--car-muted)" }}>· {c.color}</span>}</td>
                    <td className="px-4 py-3"><Plate value={c.licensePlate} /></td>
                    <td className="px-4 py-3" style={{ color: "var(--car-muted)" }}>{c.showroomName || "-"}</td>
                    <td className="car-mono px-4 py-3 text-right">{num(c.mileage)} km</td>
                    <td className="car-mono px-4 py-3 text-right" style={{ color: "var(--car-muted)" }}>{thb(c.costPrice)}</td>
                    <td className="car-mono px-4 py-3 text-right font-semibold">{thb(c.sellingPrice)}</td>
                    <td className="px-4 py-3"><StatusPill tone={st.tone}>{st.label}</StatusPill></td>
                    <td className="whitespace-nowrap px-2 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(c)} aria-label="แก้ไข"><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setDeleting(c)} aria-label="ลบ"><Trash2 className="size-4" /></Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="car-body max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle className="car-display text-xl">{editing ? "แก้ไขรถ" : "เพิ่มรถใหม่"}</DialogTitle></DialogHeader>
          <div className="space-y-6">
            <FormSection title="ข้อมูลรถ">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Field label="ยี่ห้อ" required className="col-span-2"><Input value={form.brand} onChange={set("brand")} placeholder="Toyota" autoFocus /></Field>
                <Field label="รุ่น" required className="col-span-2"><Input value={form.model} onChange={set("model")} placeholder="Camry" /></Field>
                <Field label="ปี"><Input type="number" value={form.year} onChange={set("year")} placeholder="2024" /></Field>
                <Field label="สี"><Input value={form.color} onChange={set("color")} /></Field>
                <Field label="ทะเบียน"><Input value={form.licensePlate} onChange={set("licensePlate")} placeholder="1กข 1234" /></Field>
                <Field label="เลขไมล์ (km)"><Input type="number" value={form.mileage} onChange={set("mileage")} /></Field>
                <Field label="VIN" className="col-span-2 sm:col-span-4"><Input className="car-mono" value={form.vin} onChange={set("vin")} /></Field>
              </div>
            </FormSection>
            <FormSection title="สเปก">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <Field label="เครื่องยนต์"><Input value={form.engineSize} onChange={set("engineSize")} placeholder="2.0L" /></Field>
                <Field label="เชื้อเพลิง">
                  <Select value={form.fuelType || "none"} onValueChange={v => setForm({ ...form, fuelType: v === "none" ? "" : v })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">ไม่ระบุ</SelectItem>{Object.entries(fuelMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="เกียร์">
                  <Select value={form.transmission || "none"} onValueChange={v => setForm({ ...form, transmission: v === "none" ? "" : v })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">ไม่ระบุ</SelectItem>{Object.entries(gearMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
              </div>
            </FormSection>
            <FormSection title="ราคา & สถานะ">
              <div className="grid grid-cols-2 gap-4">
                <Field label="ราคาทุน"><Input type="number" value={form.costPrice} onChange={set("costPrice")} /></Field>
                <Field label="ราคาขาย"><Input type="number" value={form.sellingPrice} onChange={set("sellingPrice")} /></Field>
                <Field label="โชว์รูม">
                  <Select value={form.showroomId || "none"} onValueChange={v => setForm({ ...form, showroomId: v === "none" ? "" : v })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">ไม่ระบุ</SelectItem>{showrooms.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="สถานะ">
                  <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.entries(statusMap).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
                  </Select>
                </Field>
                <Field label="รายละเอียด" className="col-span-2"><Textarea value={form.description} onChange={set("description")} rows={2} /></Field>
                <Field label="หมายเหตุ (ภายใน)" className="col-span-2"><Textarea value={form.notes} onChange={set("notes")} rows={2} /></Field>
              </div>
            </FormSection>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSave}>{editing ? "บันทึก" : "เพิ่มรถ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}
        title={`ลบ ${deleting?.brand ?? ""} ${deleting?.model ?? ""} ?`} description="การลบไม่สามารถย้อนกลับได้" onConfirm={handleDelete} />
    </CarPage>
  )
}
