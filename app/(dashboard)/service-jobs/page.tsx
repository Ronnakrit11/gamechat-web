"use client"

import * as React from "react"
import { Plus, Wrench, LayoutGrid, Rows3, User, Trash2, Check, Play, PackageSearch, Truck, Ban } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { serviceJobApi, carApi, carCustomerApi, carPartApi, type ServiceJob, type Car, type CarCustomer, type CarPart } from "@/lib/api"
import { thb, dateTime } from "@/lib/car-format"
import { CarPage, ConfirmDialog, EmptyState, Field, FilterTabs, Plate, SearchBox, StatusPill, accentBtn, type Tone } from "@/components/car/kit"

const jobTypeMap: Record<string, string> = { paint_shop: "อู่สี", repair: "ซ่อม", body_repair: "ซ่อมตัวถัง", detailing: "ขัดเคลือบ", inspection: "ตรวจสภาพ", other: "อื่นๆ" }
const statusMap: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "รอดำเนินการ", tone: "amber" },
  in_progress: { label: "กำลังทำ", tone: "blue" },
  waiting_parts: { label: "รออะไหล่", tone: "orange" },
  completed: { label: "เสร็จ", tone: "green" },
  delivered: { label: "ส่งมอบแล้ว", tone: "violet" },
  cancelled: { label: "ยกเลิก", tone: "red" },
}
const boardCols = ["pending", "in_progress", "waiting_parts", "completed", "delivered"]
const emptyForm = { carId: "", customerId: "", jobType: "repair", title: "", description: "", externalPlate: "", externalBrand: "", externalModel: "", estimatedPrice: "", notes: "" }
const emptyItem = { partId: "", partName: "", quantity: "1", unitPrice: "", isLabor: false }

const carLabel = (j: ServiceJob) => j.carName || [j.externalBrand, j.externalModel].filter(Boolean).join(" ") || "ไม่ระบุรถ"

export default function ServiceJobsPage() {
  const [jobs, setJobs] = React.useState<ServiceJob[]>([])
  const [cars, setCars] = React.useState<Car[]>([])
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [parts, setParts] = React.useState<CarPart[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showCreate, setShowCreate] = React.useState(false)
  const [selected, setSelected] = React.useState<ServiceJob | null>(null)
  const [cancelOpen, setCancelOpen] = React.useState(false)
  const [filterType, setFilterType] = React.useState("all")
  const [view, setView] = React.useState<"board" | "list">("board")
  const [listStatus, setListStatus] = React.useState("all")
  const [search, setSearch] = React.useState("")
  const [form, setForm] = React.useState(emptyForm)
  const [itemForm, setItemForm] = React.useState(emptyItem)
  const [statusNote, setStatusNote] = React.useState("")

  const fetchData = async () => {
    setIsLoading(true)
    const [jRes, cRes, cuRes, pRes] = await Promise.all([serviceJobApi.list(), carApi.list(), carCustomerApi.list(), carPartApi.list()])
    if (jRes.data) setJobs(jRes.data)
    if (cRes.data) setCars(cRes.data)
    if (cuRes.data) setCustomers(cuRes.data)
    if (pRes.data) setParts(pRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [])

  const reloadSelected = async (id: string) => { const res = await serviceJobApi.get(id); if (res.data) setSelected(res.data) }
  const handleView = async (id: string) => { const res = await serviceJobApi.get(id); if (res.data) { setStatusNote(""); setItemForm(emptyItem); setSelected(res.data) } }

  const handleSaveJob = async () => {
    if (!form.title) { toast.error("กรุณากรอกชื่องาน"); return }
    const data = { ...form, estimatedPrice: parseFloat(form.estimatedPrice) || 0, carId: form.carId === "none" ? "" : form.carId, customerId: form.customerId === "none" ? "" : form.customerId }
    const res = await serviceJobApi.create(data)
    if (res.error) { toast.error(res.error); return }
    toast.success("สร้างงานสำเร็จ")
    setShowCreate(false); fetchData()
  }

  const handleStatusChange = async (status: string) => {
    if (!selected) return
    await serviceJobApi.updateStatus(selected.id, status, statusNote)
    toast.success("อัปเดตสถานะสำเร็จ")
    setStatusNote(""); await reloadSelected(selected.id); fetchData()
  }

  const handleAddItem = async () => {
    if (!selected) return
    if (!itemForm.partName && !itemForm.partId) { toast.error("กรุณาเลือกอะไหล่หรือกรอกชื่อ"); return }
    await serviceJobApi.addItem(selected.id, { partId: itemForm.partId === "none" ? "" : itemForm.partId, partName: itemForm.partName, quantity: parseFloat(itemForm.quantity) || 1, unitPrice: parseFloat(itemForm.unitPrice) || 0, isLabor: itemForm.isLabor })
    toast.success("เพิ่มรายการสำเร็จ")
    setItemForm(emptyItem); await reloadSelected(selected.id); fetchData()
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!selected) return
    await serviceJobApi.deleteItem(selected.id, itemId)
    toast.success("ลบรายการสำเร็จ"); await reloadSelected(selected.id); fetchData()
  }

  const handlePartSelect = (partId: string) => {
    const p = parts.find(x => x.id === partId)
    setItemForm({ ...itemForm, partId, partName: p?.name || "", unitPrice: p?.sellingPrice?.toString() || itemForm.unitPrice })
  }

  const q = search.trim().toLowerCase()
  const base = jobs.filter(j =>
    (filterType === "all" || j.jobType === filterType) &&
    (!q || [j.jobNumber, j.title, j.customerName, j.carName, j.externalPlate, j.externalBrand, j.externalModel].join(" ").toLowerCase().includes(q)))
  const countBy = (s: string) => base.filter(j => j.status === s).length
  const listShown = listStatus === "all" ? base : base.filter(j => j.status === listStatus)
  const active = jobs.filter(j => ["pending", "in_progress", "waiting_parts"].includes(j.status)).length

  const JobCard = ({ j, i }: { j: ServiceJob; i: number }) => {
    const st = statusMap[j.status]
    return (
      <button onClick={() => handleView(j.id)} data-tone={st?.tone} style={{ ["--i" as string]: Math.min(i, 8) }}
        className="car-card car-rise relative w-full overflow-hidden p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-[color:var(--car-accent)] focus-visible:outline-2 focus-visible:outline-[var(--car-accent)]">
        <div className="flex items-center justify-between gap-2">
          <span className="car-mono text-[11px] font-medium" style={{ color: "var(--car-muted)" }}>{j.jobNumber}</span>
          <span className="rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ background: "var(--car-line-soft)" }}>{jobTypeMap[j.jobType] || j.jobType}</span>
        </div>
        <h4 className="car-display mt-1.5 line-clamp-2 font-semibold leading-snug">{j.title}</h4>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" style={{ color: "var(--car-muted)" }}>
          <span>{carLabel(j)}</span>{j.externalPlate && <Plate value={j.externalPlate} className="!text-[11px] !px-1.5 !py-0" />}
        </div>
        <div className="mt-3 flex items-end justify-between gap-2 border-t pt-2.5" style={{ borderColor: "var(--car-line-soft)" }}>
          <span className="flex min-w-0 items-center gap-1 truncate text-xs" style={{ color: "var(--car-muted)" }}><User className="size-3.5 shrink-0" />{j.customerName || "ไม่ระบุ"}</span>
          <span className="car-mono text-sm font-semibold">{thb(j.actualPrice || j.estimatedPrice)}</span>
        </div>
      </button>
    )
  }

  const total = selected?.items?.reduce((s, it) => s + it.totalPrice, 0) ?? 0
  const sSt = selected ? statusMap[selected.status] : undefined
  const terminal = selected && ["delivered", "cancelled"].includes(selected.status)

  return (
    <CarPage
      crumb="งานซ่อม / อู่สี"
      kicker={isLoading ? "ศูนย์ซ่อม" : `งานค้างในอู่ ${active} งาน`}
      title="งานซ่อม / อู่สี"
      subtitle="บอร์ดงานในอู่ ลากสายตาจากคิวรอไปจนส่งมอบรถ"
      actions={<Button className={accentBtn} onClick={() => { setForm(emptyForm); setShowCreate(true) }}><Plus className="size-4" /> สร้างงาน</Button>}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-full border p-0.5" style={{ borderColor: "var(--car-line)" }} role="group" aria-label="มุมมอง">
          {([["board", LayoutGrid, "บอร์ด"], ["list", Rows3, "รายการ"]] as const).map(([v, Icon, label]) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className="car-body flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors"
              style={view === v ? { background: "var(--car-ink)", color: "var(--car-canvas)" } : { color: "var(--car-muted)" }}>
              <Icon className="size-4" />{label}
            </button>
          ))}
        </div>
        {view === "list" && <FilterTabs value={listStatus} onChange={setListStatus} options={[
          { value: "all", label: "ทั้งหมด", count: base.length },
          ...Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.label, count: countBy(k), tone: v.tone })),
        ]} />}
        <div className="ml-auto flex items-center gap-2">
          <SearchBox value={search} onChange={setSearch} placeholder="เลขงาน ชื่องาน ทะเบียน…" className="w-56" />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="h-10 w-[140px] rounded-full bg-[var(--car-surface)]" aria-label="ประเภทงาน"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกประเภท</SelectItem>
              {Object.entries(jobTypeMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? <div className="car-card h-72 animate-pulse" style={{ boxShadow: "none" }} aria-busy /> : jobs.length === 0 ? (
        <EmptyState icon={<Wrench />} title="ยังไม่มีงานในอู่" hint="สร้างงานแรกเพื่อเริ่มติดตามความคืบหน้า"
          action={<Button className={accentBtn} onClick={() => { setForm(emptyForm); setShowCreate(true) }}><Plus className="size-4" /> สร้างงาน</Button>} />
      ) : view === "board" ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-8 sm:px-8">
          <div className="grid min-w-[1180px] grid-cols-5 gap-3">
            {boardCols.map(col => {
              const st = statusMap[col]
              const items = base.filter(j => j.status === col)
              return (
                <section key={col} data-tone={st.tone} aria-label={st.label} className="flex flex-col rounded-2xl p-2" style={{ background: "color-mix(in oklab, var(--car-line-soft) 70%, transparent)" }}>
                  <header className="flex items-center justify-between px-2 pb-2 pt-1">
                    <h3 className="car-display flex items-center gap-2 text-sm font-semibold"><span className="car-tone-bg size-2.5 rounded-full" />{st.label}</h3>
                    <span className="car-mono rounded-full px-2 text-xs" style={{ background: "var(--car-surface)" }}>{items.length}</span>
                  </header>
                  <div className="flex flex-col gap-2.5">
                    {items.length === 0
                      ? <p className="rounded-xl border border-dashed px-3 py-8 text-center text-xs" style={{ borderColor: "var(--car-line)", color: "var(--car-muted)" }}>ว่าง</p>
                      : items.map((j, i) => <JobCard key={j.id} j={j} i={i} />)}
                  </div>
                </section>
              )
            })}
          </div>
          {countBy("cancelled") > 0 && <p className="mt-2 text-xs" style={{ color: "var(--car-muted)" }}>ซ่อนงานที่ยกเลิก {countBy("cancelled")} งาน — ดูได้ในมุมมอง “รายการ”</p>}
        </div>
      ) : listShown.length === 0 ? (
        <EmptyState icon={<Wrench />} title="ไม่มีงาน" hint="ลองเปลี่ยนตัวกรอง" />
      ) : (
        <div className="car-card car-rise overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="car-display text-left text-[11px] uppercase tracking-wider" style={{ color: "var(--car-muted)" }}>
                {["เลขงาน", "งาน", "รถ", "ลูกค้า", "ประเมิน", "ราคาจริง", "สถานะ"].map((h, i) => <th key={h} className={`px-4 py-3 ${i === 4 || i === 5 ? "text-right" : ""}`}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {listShown.map(j => {
                const st = statusMap[j.status]
                return (
                  <tr key={j.id} tabIndex={0} onClick={() => handleView(j.id)} onKeyDown={e => e.key === "Enter" && handleView(j.id)}
                    className="cursor-pointer border-t transition-colors hover:bg-[var(--car-raised)] focus-visible:bg-[var(--car-raised)] focus-visible:outline-none" style={{ borderColor: "var(--car-line-soft)" }}>
                    <td className="car-mono px-4 py-3 text-xs" style={{ color: "var(--car-muted)" }}>{j.jobNumber}</td>
                    <td className="px-4 py-3"><span className="car-display font-semibold">{j.title}</span> <span className="ml-1 text-xs" style={{ color: "var(--car-muted)" }}>{jobTypeMap[j.jobType] || j.jobType}</span></td>
                    <td className="px-4 py-3">{carLabel(j)} {j.externalPlate && <Plate value={j.externalPlate} className="ml-1 !text-[11px] !px-1.5 !py-0" />}</td>
                    <td className="px-4 py-3" style={{ color: "var(--car-muted)" }}>{j.customerName || "-"}</td>
                    <td className="car-mono px-4 py-3 text-right" style={{ color: "var(--car-muted)" }}>{thb(j.estimatedPrice)}</td>
                    <td className="car-mono px-4 py-3 text-right font-semibold">{thb(j.actualPrice)}</td>
                    <td className="px-4 py-3">{st && <StatusPill tone={st.tone}>{st.label}</StatusPill>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Job detail drawer */}
      <Sheet open={!!selected} onOpenChange={o => !o && setSelected(null)}>
        <SheetContent className="car-body w-full gap-0 overflow-y-auto sm:max-w-xl">
          {selected && (
            <>
              <SheetHeader className="border-b p-5 pr-12" style={{ borderColor: "var(--car-line)" }}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="car-mono text-xs" style={{ color: "var(--car-muted)" }}>{selected.jobNumber}</span>
                  {sSt && <StatusPill tone={sSt.tone}>{sSt.label}</StatusPill>}
                  <span className="rounded px-1.5 py-0.5 text-[11px] font-medium" style={{ background: "var(--car-line-soft)" }}>{jobTypeMap[selected.jobType] || selected.jobType}</span>
                </div>
                <SheetTitle className="car-display text-2xl leading-tight">{selected.title}</SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>{carLabel(selected)}</span>{selected.externalPlate && <Plate value={selected.externalPlate} />}
                  <span className="flex items-center gap-1"><User className="size-3.5" />{selected.customerName || "ไม่ระบุลูกค้า"}</span>
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-6 p-5">
                {selected.description && <p className="text-sm" style={{ color: "var(--car-muted)" }}>{selected.description}</p>}

                <div className="grid grid-cols-2 gap-3">
                  <div className="car-card p-3" style={{ boxShadow: "none" }}><p className="text-xs" style={{ color: "var(--car-muted)" }}>ราคาประเมิน</p><p className="car-display car-mono text-xl font-semibold">{thb(selected.estimatedPrice)}</p></div>
                  <div className="car-card p-3" style={{ boxShadow: "none" }}><p className="text-xs" style={{ color: "var(--car-muted)" }}>ราคาจริง</p><p className="car-display car-mono text-xl font-semibold" style={{ color: "var(--car-accent)" }}>{thb(selected.actualPrice)}</p></div>
                </div>

                {!terminal && (
                  <section className="space-y-2">
                    <Label className="car-display text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--car-muted)" }}>ขั้นตอนถัดไป</Label>
                    <Input placeholder="หมายเหตุประกอบการเปลี่ยนสถานะ (ไม่บังคับ)" value={statusNote} onChange={e => setStatusNote(e.target.value)} />
                    <div className="flex flex-wrap gap-2">
                      {selected.status === "pending" && <Button size="sm" className={accentBtn + " h-9"} onClick={() => handleStatusChange("in_progress")}><Play className="size-4" /> เริ่มทำ</Button>}
                      {selected.status === "in_progress" && <>
                        <Button size="sm" variant="outline" className="h-9 rounded-full" onClick={() => handleStatusChange("waiting_parts")}><PackageSearch className="size-4" /> รออะไหล่</Button>
                        <Button size="sm" className={accentBtn + " h-9"} onClick={() => handleStatusChange("completed")}><Check className="size-4" /> งานเสร็จ</Button>
                      </>}
                      {selected.status === "waiting_parts" && <Button size="sm" className={accentBtn + " h-9"} onClick={() => handleStatusChange("in_progress")}><Play className="size-4" /> กลับมาทำต่อ</Button>}
                      {selected.status === "completed" && <Button size="sm" className={accentBtn + " h-9"} onClick={() => handleStatusChange("delivered")}><Truck className="size-4" /> ส่งมอบรถ</Button>}
                      <Button size="sm" variant="ghost" className="ml-auto h-9 text-destructive hover:text-destructive" onClick={() => setCancelOpen(true)}><Ban className="size-4" /> ยกเลิกงาน</Button>
                    </div>
                  </section>
                )}

                <section className="space-y-2">
                  <Label className="car-display text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--car-muted)" }}>อะไหล่ / ค่าแรง</Label>
                  {selected.items && selected.items.length > 0 ? (
                    <div className="car-card overflow-hidden" style={{ boxShadow: "none" }}>
                      <table className="w-full text-sm">
                        <tbody>
                          {selected.items.map(it => (
                            <tr key={it.id} className="border-b last:border-0" style={{ borderColor: "var(--car-line-soft)" }}>
                              <td className="px-3 py-2">{it.partName} {it.isLabor && <StatusPill tone="teal" className="ml-1 !text-[11px]">ค่าแรง</StatusPill>}
                                <div className="car-mono text-xs" style={{ color: "var(--car-muted)" }}>{it.quantity} × {thb(it.unitPrice)}</div></td>
                              <td className="car-mono px-3 py-2 text-right font-semibold">{thb(it.totalPrice)}</td>
                              <td className="w-10 pr-2"><Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" onClick={() => handleDeleteItem(it.id)} aria-label={`ลบ ${it.partName}`}><Trash2 className="size-4" /></Button></td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot><tr style={{ background: "var(--car-line-soft)" }}><td className="px-3 py-2 text-xs font-medium">รวม</td><td className="car-mono px-3 py-2 text-right font-bold">{thb(total)}</td><td /></tr></tfoot>
                      </table>
                    </div>
                  ) : <p className="rounded-xl border border-dashed p-4 text-center text-xs" style={{ borderColor: "var(--car-line)", color: "var(--car-muted)" }}>ยังไม่มีรายการ</p>}

                  {!terminal && (
                    <div className="car-card space-y-3 p-3" style={{ boxShadow: "none" }}>
                      <Select value={itemForm.partId || "none"} onValueChange={handlePartSelect}>
                        <SelectTrigger className="w-full" aria-label="เลือกอะไหล่"><SelectValue placeholder="เลือกจากคลัง" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">กรอกเอง / ค่าแรง</SelectItem>
                          {parts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (คงเหลือ {p.currentStock})</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <div className="grid grid-cols-6 gap-2">
                        <Input className="col-span-3" placeholder="ชื่อรายการ" aria-label="ชื่อรายการ" value={itemForm.partName} onChange={e => setItemForm({ ...itemForm, partName: e.target.value })} />
                        <Input className="col-span-1" type="number" placeholder="จำนวน" aria-label="จำนวน" value={itemForm.quantity} onChange={e => setItemForm({ ...itemForm, quantity: e.target.value })} />
                        <Input className="col-span-2" type="number" placeholder="ราคา/หน่วย" aria-label="ราคาต่อหน่วย" value={itemForm.unitPrice} onChange={e => setItemForm({ ...itemForm, unitPrice: e.target.value })} />
                      </div>
                      <div className="flex items-center justify-between">
                        <label className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={itemForm.isLabor} onCheckedChange={v => setItemForm({ ...itemForm, isLabor: v === true })} /> เป็นค่าแรง</label>
                        <Button size="sm" className="rounded-full" onClick={handleAddItem}><Plus className="size-4" /> เพิ่มรายการ</Button>
                      </div>
                    </div>
                  )}
                </section>

                {selected.logs && selected.logs.length > 0 && (
                  <section className="space-y-3">
                    <Label className="car-display text-[11px] uppercase tracking-[0.2em]" style={{ color: "var(--car-muted)" }}>ประวัติสถานะ</Label>
                    <ol className="relative ml-1.5 space-y-4 border-l pl-5" style={{ borderColor: "var(--car-line)" }}>
                      {[...selected.logs].reverse().map(log => {
                        const ls = statusMap[log.status]
                        return (
                          <li key={log.id} data-tone={ls?.tone} className="relative">
                            <span className="car-tone-bg absolute -left-[26px] top-1 size-3 rounded-full ring-4" style={{ ["--tw-ring-color" as string]: "var(--car-canvas)" }} />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              {ls ? <StatusPill tone={ls.tone}>{ls.label}</StatusPill> : <span>{log.status}</span>}
                              <time className="car-mono text-xs" style={{ color: "var(--car-muted)" }}>{dateTime(log.createdAt)}</time>
                            </div>
                            {log.note && <p className="mt-1 text-sm" style={{ color: "var(--car-muted)" }}>{log.note}</p>}
                          </li>
                        )
                      })}
                    </ol>
                  </section>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Create dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="car-body max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="car-display text-xl">สร้างงานซ่อม / อู่สี</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="ชื่องาน" required><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="เช่น ทำสีรอบคัน" autoFocus /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="ประเภทงาน">
                <Select value={form.jobType} onValueChange={v => setForm({ ...form, jobType: v })}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(jobTypeMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field label="ราคาประเมิน"><Input type="number" value={form.estimatedPrice} onChange={e => setForm({ ...form, estimatedPrice: e.target.value })} /></Field>
            </div>
            <Field label="รถในสต็อก (ถ้ามี)">
              <Select value={form.carId || "none"} onValueChange={v => setForm({ ...form, carId: v })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่มี / รถภายนอก</SelectItem>
                  {cars.map(c => <SelectItem key={c.id} value={c.id}>{c.brand} {c.model} — {c.licensePlate || "ไม่มีทะเบียน"}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            {(!form.carId || form.carId === "none") && (
              <div className="grid grid-cols-3 gap-3 rounded-xl border border-dashed p-3" style={{ borderColor: "var(--car-line)" }}>
                <Field label="ทะเบียน"><Input value={form.externalPlate} onChange={e => setForm({ ...form, externalPlate: e.target.value })} /></Field>
                <Field label="ยี่ห้อ"><Input value={form.externalBrand} onChange={e => setForm({ ...form, externalBrand: e.target.value })} /></Field>
                <Field label="รุ่น"><Input value={form.externalModel} onChange={e => setForm({ ...form, externalModel: e.target.value })} /></Field>
              </div>
            )}
            <Field label="ลูกค้า">
              <Select value={form.customerId || "none"} onValueChange={v => setForm({ ...form, customerId: v })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="รายละเอียด"><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSaveJob}>สร้างงาน</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={cancelOpen} onOpenChange={setCancelOpen} confirmLabel="ยกเลิกงาน"
        title={`ยกเลิกงาน ${selected?.jobNumber ?? ""} ?`} description="สถานะจะเปลี่ยนเป็น “ยกเลิก” และแก้ไขรายการไม่ได้อีก"
        onConfirm={() => handleStatusChange("cancelled")} />
    </CarPage>
  )
}
