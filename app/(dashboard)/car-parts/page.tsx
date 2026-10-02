"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, AlertTriangle, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { carPartApi, type CarPart } from "@/lib/api"
import { thb, num } from "@/lib/car-format"
import { CarPage, ConfirmDialog, EmptyState, Field, FilterTabs, SearchBox, Stat, StatusPill, accentBtn } from "@/components/car/kit"

const emptyForm = { sku: "", name: "", category: "", description: "", costPrice: "", sellingPrice: "", currentStock: "", minStock: "", unit: "ชิ้น" }

export default function CarPartsPage() {
  const [parts, setParts] = React.useState<CarPart[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CarPart | null>(null)
  const [deleting, setDeleting] = React.useState<CarPart | null>(null)
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<"all" | "low">("all")
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => { setIsLoading(true); const r = await carPartApi.list(); if (r.data) setParts(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (p: CarPart) => {
    setEditing(p)
    setForm({ sku: p.sku, name: p.name, category: p.category, description: p.description, costPrice: p.costPrice.toString(), sellingPrice: p.sellingPrice.toString(), currentStock: p.currentStock.toString(), minStock: p.minStock.toString(), unit: p.unit })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อ"); return }
    const data = { ...form, costPrice: parseFloat(form.costPrice) || 0, sellingPrice: parseFloat(form.sellingPrice) || 0, currentStock: parseFloat(form.currentStock) || 0, minStock: parseFloat(form.minStock) || 0 }
    if (editing) { await carPartApi.update(editing.id, data); toast.success("แก้ไขสำเร็จ") }
    else { await carPartApi.create(data); toast.success("เพิ่มสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async () => { if (!deleting) return; await carPartApi.delete(deleting.id); toast.success("ลบสำเร็จ"); fetchData() }

  const isLow = (p: CarPart) => p.currentStock <= p.minStock
  const lowCount = parts.filter(isLow).length
  const stockValue = parts.reduce((s, p) => s + p.costPrice * p.currentStock, 0)
  const q = search.trim().toLowerCase()
  const shown = parts.filter(p => (filter === "all" || isLow(p)) && (!q || [p.sku, p.name, p.category].join(" ").toLowerCase().includes(q)))
  const set = (k: keyof typeof emptyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value })

  return (
    <CarPage
      crumb="อะไหล่/อุปกรณ์"
      kicker={isLoading ? "คลังอะไหล่" : `${parts.length} รายการ`}
      title="อะไหล่ / อุปกรณ์"
      subtitle="เห็นทันทีว่าชิ้นไหนใกล้หมดและต้องสั่งเพิ่ม"
      actions={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มอะไหล่</Button>}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat index={1} tone="slate" icon={<Package />} label="รายการทั้งหมด" value={isLoading ? "–" : num(parts.length)} />
        <Stat index={2} tone="red" icon={<AlertTriangle />} emphasis={lowCount > 0} label="ใกล้หมด / หมด" value={isLoading ? "–" : num(lowCount)} hint={lowCount ? "ถึงจุดสั่งซื้อแล้ว" : "สต็อกปกติ"} />
        <Stat index={3} tone="teal" icon={<Package />} label="มูลค่าสต็อก (ทุน)" value={isLoading ? "–" : thb(stockValue)} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <FilterTabs value={filter} onChange={setFilter} options={[
          { value: "all", label: "ทั้งหมด", count: parts.length },
          { value: "low", label: "ใกล้หมด", count: lowCount, tone: "red" },
        ]} />
        <SearchBox value={search} onChange={setSearch} placeholder="SKU ชื่อ หรือหมวดหมู่…" className="ml-auto w-64" />
      </div>

      {isLoading ? <div className="car-card h-64 animate-pulse" style={{ boxShadow: "none" }} aria-busy /> : shown.length === 0 ? (
        <EmptyState icon={<Package />} title={parts.length ? "ไม่พบอะไหล่" : "ยังไม่มีอะไหล่"} hint={parts.length ? "ลองเปลี่ยนตัวกรองหรือคำค้นหา" : "เพิ่มอะไหล่ชิ้นแรกเข้าคลัง"}
          action={!parts.length && <Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มอะไหล่</Button>} />
      ) : (
        <div className="car-card car-rise overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="car-display text-left text-[11px] uppercase tracking-wider" style={{ color: "var(--car-muted)" }}>
                <th className="px-4 py-3">SKU</th><th className="px-4 py-3">อะไหล่</th><th className="px-4 py-3">หมวด</th>
                <th className="px-4 py-3 text-right">ทุน</th><th className="px-4 py-3 text-right">ขาย</th><th className="px-4 py-3 w-56">สต็อก</th><th />
              </tr>
            </thead>
            <tbody>
              {shown.map(p => {
                const low = isLow(p)
                const cap = Math.max(p.minStock * 3, p.currentStock, 1)
                const pct = Math.min((p.currentStock / cap) * 100, 100)
                const minPct = Math.min((p.minStock / cap) * 100, 100)
                return (
                  <tr key={p.id} data-tone={low ? "red" : "green"} className="border-t transition-colors hover:bg-[var(--car-raised)]" style={{ borderColor: "var(--car-line-soft)" }}>
                    <td className="car-mono px-4 py-3 text-xs" style={{ color: "var(--car-muted)" }}>{p.sku || "-"}</td>
                    <td className="px-4 py-3"><span className="car-display font-semibold">{p.name}</span>{low && <StatusPill tone="red" className="ml-2">{p.currentStock <= 0 ? "หมด" : "ใกล้หมด"}</StatusPill>}</td>
                    <td className="px-4 py-3" style={{ color: "var(--car-muted)" }}>{p.category || "-"}</td>
                    <td className="car-mono px-4 py-3 text-right" style={{ color: "var(--car-muted)" }}>{thb(p.costPrice)}</td>
                    <td className="car-mono px-4 py-3 text-right font-semibold">{thb(p.sellingPrice)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className={`car-mono text-sm font-semibold ${low ? "car-tone-text" : ""}`}>{num(p.currentStock)} <span className="font-normal" style={{ color: "var(--car-muted)" }}>{p.unit}</span></span>
                        <span className="car-mono" style={{ color: "var(--car-muted)" }}>min {num(p.minStock)}</span>
                      </div>
                      <div className="relative mt-1.5 h-1.5 rounded-full" style={{ background: "var(--car-line)" }} role="meter" aria-valuenow={p.currentStock} aria-valuemin={0} aria-valuemax={cap} aria-label={`สต็อก ${p.name}`}>
                        <div className="car-tone-bg h-full rounded-full" style={{ width: `${pct}%` }} />
                        <span className="absolute -top-0.5 h-2.5 w-px" style={{ left: `${minPct}%`, background: "var(--car-ink)" }} />
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(p)} aria-label={`แก้ไข ${p.name}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setDeleting(p)} aria-label={`ลบ ${p.name}`}><Trash2 className="size-4" /></Button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="car-body">
          <DialogHeader><DialogTitle className="car-display text-xl">{editing ? "แก้ไขอะไหล่" : "เพิ่มอะไหล่"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <Field label="SKU"><Input className="car-mono" value={form.sku} onChange={set("sku")} /></Field>
            <Field label="ชื่อ" required><Input value={form.name} onChange={set("name")} autoFocus /></Field>
            <Field label="หมวดหมู่"><Input value={form.category} onChange={set("category")} /></Field>
            <Field label="หน่วย"><Input value={form.unit} onChange={set("unit")} /></Field>
            <Field label="ราคาทุน"><Input type="number" value={form.costPrice} onChange={set("costPrice")} /></Field>
            <Field label="ราคาขาย"><Input type="number" value={form.sellingPrice} onChange={set("sellingPrice")} /></Field>
            <Field label="สต็อกปัจจุบัน"><Input type="number" value={form.currentStock} onChange={set("currentStock")} /></Field>
            <Field label="สต็อกขั้นต่ำ (จุดสั่งซื้อ)"><Input type="number" value={form.minStock} onChange={set("minStock")} /></Field>
            <Field label="รายละเอียด" className="col-span-2"><Textarea value={form.description} onChange={set("description")} rows={2} /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSave}>{editing ? "บันทึก" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}
        title={`ลบ “${deleting?.name ?? ""}” ?`} description="การลบไม่สามารถย้อนกลับได้" onConfirm={handleDelete} />
    </CarPage>
  )
}
