"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MapPin, Phone, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { showroomApi, type Showroom } from "@/lib/api"
import { CarPage, CardGridSkeleton, ConfirmDialog, EmptyState, Field, StatusPill, accentBtn } from "@/components/car/kit"

const emptyForm = { name: "", address: "", phone: "" }

export default function ShowroomsPage() {
  const [list, setList] = React.useState<Showroom[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<Showroom | null>(null)
  const [deleting, setDeleting] = React.useState<Showroom | null>(null)
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => { setIsLoading(true); const r = await showroomApi.list(); if (r.data) setList(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (s: Showroom) => { setEditing(s); setForm({ name: s.name, address: s.address, phone: s.phone }); setShowDialog(true) }

  const handleSave = async () => {
    if (!form.name) { toast.error("กรุณากรอกชื่อ"); return }
    if (editing) { await showroomApi.update(editing.id, form); toast.success("แก้ไขสำเร็จ") }
    else { await showroomApi.create(form); toast.success("สร้างสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async () => {
    if (!deleting) return
    await showroomApi.delete(deleting.id); toast.success("ลบสำเร็จ"); fetchData()
  }

  const active = list.filter(s => s.isActive).length

  return (
    <CarPage
      crumb="โชว์รูม"
      kicker={isLoading ? "สาขา" : `${list.length} สาขา · เปิด ${active}`}
      title="โชว์รูม / สาขา"
      subtitle="จุดจอดรถและหน้าร้านทั้งหมด ใช้ผูกกับรถในสต็อก"
      actions={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มโชว์รูม</Button>}
    >
      {isLoading ? <CardGridSkeleton count={3} /> : list.length === 0 ? (
        <EmptyState icon={<Building2 />} title="ยังไม่มีโชว์รูม" hint="เพิ่มสาขาแรกเพื่อเริ่มจัดรถเข้าโชว์รูม"
          action={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มโชว์รูม</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s, i) => (
            <article key={s.id} style={{ ["--i" as string]: i + 1 }}
              className="car-card car-rise group flex flex-col overflow-hidden transition-colors hover:border-[color:var(--car-accent)]">
              <div className="flex items-start gap-4 p-5">
                <span className="car-display grid size-14 shrink-0 place-items-center rounded-2xl text-xl font-bold"
                  style={{ background: "var(--car-ink)", color: "var(--car-canvas)" }}>
                  {(s.name.trim().charAt(0) || "?").toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="car-display truncate text-lg font-semibold leading-tight">{s.name}</h3>
                  <StatusPill tone={s.isActive ? "green" : "slate"} className="mt-1.5">{s.isActive ? "เปิดให้บริการ" : "ปิด"}</StatusPill>
                </div>
              </div>
              <dl className="space-y-2 border-t px-5 py-4 text-sm" style={{ borderColor: "var(--car-line-soft)" }}>
                <div className="flex gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: "var(--car-muted)" }} />
                  <dd className={s.address ? "" : "opacity-50"}>{s.address || "ยังไม่ระบุที่อยู่"}</dd>
                </div>
                <div className="flex gap-2.5">
                  <Phone className="mt-0.5 size-4 shrink-0" style={{ color: "var(--car-muted)" }} />
                  <dd className="car-mono">
                    {s.phone ? <a href={`tel:${s.phone}`} className="underline-offset-4 hover:underline">{s.phone}</a> : <span className="opacity-50">ยังไม่ระบุเบอร์</span>}
                  </dd>
                </div>
              </dl>
              <div className="mt-auto flex justify-end gap-1 border-t px-3 py-2" style={{ borderColor: "var(--car-line-soft)" }}>
                <Button variant="ghost" size="sm" onClick={() => handleEdit(s)} aria-label={`แก้ไข ${s.name}`}><Pencil className="size-4" /> แก้ไข</Button>
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleting(s)} aria-label={`ลบ ${s.name}`}><Trash2 className="size-4" /> ลบ</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="car-body">
          <DialogHeader>
            <DialogTitle className="car-display text-xl">{editing ? "แก้ไขโชว์รูม" : "เพิ่มโชว์รูม"}</DialogTitle>
            <DialogDescription>ข้อมูลนี้จะแสดงตอนเลือกโชว์รูมให้รถแต่ละคัน</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="ชื่อสาขา" required><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="เช่น สาขารามอินทรา" autoFocus /></Field>
            <Field label="ที่อยู่"><Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} /></Field>
            <Field label="เบอร์โทร"><Input inputMode="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="02-xxx-xxxx" /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSave}>{editing ? "บันทึก" : "สร้าง"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}
        title={`ลบ “${deleting?.name}” ?`} description="การลบไม่สามารถย้อนกลับได้" onConfirm={handleDelete} />
    </CarPage>
  )
}
