"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Phone, Mail, MessageCircle, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { carCustomerApi, type CarCustomer } from "@/lib/api"
import { initials } from "@/lib/car-format"
import { CarPage, CardGridSkeleton, ConfirmDialog, EmptyState, Field, SearchBox, accentBtn } from "@/components/car/kit"

const emptyForm = { firstName: "", lastName: "", phone: "", email: "", lineId: "", address: "", notes: "" }
const hues = [28, 150, 250, 330, 85, 195, 295]
const hueOf = (s: string) => hues[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length]

export default function CarCustomersPage() {
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CarCustomer | null>(null)
  const [deleting, setDeleting] = React.useState<CarCustomer | null>(null)
  const [search, setSearch] = React.useState("")
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => { setIsLoading(true); const r = await carCustomerApi.list(); if (r.data) setCustomers(r.data); setIsLoading(false) }
  React.useEffect(() => { fetchData() }, [])

  const handleCreate = () => { setEditing(null); setForm(emptyForm); setShowDialog(true) }
  const handleEdit = (c: CarCustomer) => { setEditing(c); setForm({ firstName: c.firstName, lastName: c.lastName, phone: c.phone, email: c.email, lineId: c.lineId, address: c.address, notes: c.notes }); setShowDialog(true) }

  const handleSave = async () => {
    if (!form.firstName) { toast.error("กรุณากรอกชื่อ"); return }
    if (editing) { await carCustomerApi.update(editing.id, form); toast.success("แก้ไขสำเร็จ") }
    else { await carCustomerApi.create(form); toast.success("เพิ่มสำเร็จ") }
    setShowDialog(false); fetchData()
  }

  const handleDelete = async () => { if (!deleting) return; await carCustomerApi.delete(deleting.id); toast.success("ลบสำเร็จ"); fetchData() }

  const q = search.trim().toLowerCase()
  const shown = q ? customers.filter(c => [c.firstName, c.lastName, c.phone, c.email, c.lineId].join(" ").toLowerCase().includes(q)) : customers

  return (
    <CarPage
      crumb="ลูกค้ารถ"
      kicker={isLoading ? "ลูกค้า" : `${customers.length} ราย`}
      title="ลูกค้ารถ"
      subtitle="ผู้ซื้อ ผู้จอง และเจ้าของรถที่เข้าอู่ พร้อมช่องทางติดต่อ"
      actions={<Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มลูกค้า</Button>}
    >
      <SearchBox value={search} onChange={setSearch} placeholder="ค้นหาชื่อ เบอร์ อีเมล หรือ LINE…" className="max-w-md" />

      {isLoading ? <CardGridSkeleton count={6} /> : shown.length === 0 ? (
        <EmptyState icon={<Users />} title={q ? "ไม่พบลูกค้าที่ค้นหา" : "ยังไม่มีลูกค้า"} hint={q ? "ลองเปลี่ยนคำค้นหา" : "เพิ่มลูกค้ารายแรกเพื่อใช้ในการจองและเปิดงานซ่อม"}
          action={!q && <Button className={accentBtn} onClick={handleCreate}><Plus className="size-4" /> เพิ่มลูกค้า</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c, i) => (
            <article key={c.id} style={{ ["--i" as string]: Math.min(i, 12) }}
              className="car-card car-rise group flex flex-col transition-colors hover:border-[color:var(--car-accent)]">
              <div className="flex items-center gap-3.5 p-5 pb-3">
                <span className="car-display grid size-12 shrink-0 place-items-center rounded-full text-base font-bold"
                  style={{ background: `oklch(0.9 0.07 ${hueOf(c.firstName + c.lastName)})`, color: `oklch(0.35 0.09 ${hueOf(c.firstName + c.lastName)})` }}>
                  {initials(c.firstName, c.lastName)}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="car-display truncate text-lg font-semibold leading-tight">{c.firstName} {c.lastName}</h3>
                  {c.address && <p className="truncate text-xs" style={{ color: "var(--car-muted)" }}>{c.address}</p>}
                </div>
                <div className="flex opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <Button variant="ghost" size="icon" className="size-8" onClick={() => handleEdit(c)} aria-label={`แก้ไข ${c.firstName}`}><Pencil className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" onClick={() => setDeleting(c)} aria-label={`ลบ ${c.firstName}`}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <ul className="space-y-1.5 px-5 pb-4 text-sm">
                <Contact icon={<Phone />} value={c.phone} href={c.phone && `tel:${c.phone}`} mono />
                <Contact icon={<Mail />} value={c.email} href={c.email && `mailto:${c.email}`} />
                <Contact icon={<MessageCircle />} value={c.lineId} prefix="LINE " />
              </ul>
              {c.notes && (
                <p className="mt-auto border-t px-5 py-3 text-xs italic line-clamp-2" style={{ borderColor: "var(--car-line-soft)", color: "var(--car-muted)" }}>“{c.notes}”</p>
              )}
            </article>
          ))}
        </div>
      )}

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="car-body">
          <DialogHeader><DialogTitle className="car-display text-xl">{editing ? "แก้ไขลูกค้า" : "เพิ่มลูกค้า"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="ชื่อ" required><Input value={form.firstName} onChange={e => setForm({ ...form, firstName: e.target.value })} autoFocus /></Field>
            <Field label="นามสกุล"><Input value={form.lastName} onChange={e => setForm({ ...form, lastName: e.target.value })} /></Field>
            <Field label="เบอร์โทร"><Input inputMode="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="อีเมล"><Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="LINE ID" className="sm:col-span-2"><Input value={form.lineId} onChange={e => setForm({ ...form, lineId: e.target.value })} /></Field>
            <Field label="ที่อยู่" className="sm:col-span-2"><Textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} rows={2} /></Field>
            <Field label="หมายเหตุ" className="sm:col-span-2"><Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button className={accentBtn} onClick={handleSave}>{editing ? "บันทึก" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleting} onOpenChange={o => !o && setDeleting(null)}
        title={`ลบ ${deleting?.firstName ?? ""} ${deleting?.lastName ?? ""} ?`} description="การลบไม่สามารถย้อนกลับได้" onConfirm={handleDelete} />
    </CarPage>
  )
}

function Contact({ icon, value, href, prefix, mono }: { icon: React.ReactNode; value?: string; href?: string | ""; prefix?: string; mono?: boolean }) {
  if (!value) return null
  const text = <span className={`truncate ${mono ? "car-mono" : ""}`}>{prefix}{value}</span>
  return (
    <li className="flex items-center gap-2.5 [&>svg]:size-4 [&>svg]:shrink-0" style={{ color: "var(--car-ink)" }}>
      <span className="[&>svg]:size-4" style={{ color: "var(--car-muted)" }}>{icon}</span>
      {href ? <a href={href} className="truncate underline-offset-4 hover:underline">{text}</a> : text}
    </li>
  )
}
