"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Search, Users, Star, Tag, Phone, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import Link from "next/link"
import {
  crmCustomerApi, crmSegmentApi,
  type CrmCustomer, type CrmSegment,
} from "@/lib/api"

const tierLabels: Record<string, string> = { normal: "ทั่วไป", silver: "Silver", gold: "Gold", platinum: "Platinum", vip: "VIP" }
const tierColors: Record<string, string> = { normal: "bg-gray-100 text-gray-700", silver: "bg-slate-200 text-slate-700", gold: "bg-yellow-100 text-yellow-700", platinum: "bg-purple-100 text-purple-700", vip: "bg-red-100 text-red-700" }

export default function CrmCustomersPage() {
  const [customers, setCustomers] = React.useState<CrmCustomer[]>([])
  const [segments, setSegments] = React.useState<CrmSegment[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<CrmCustomer | null>(null)
  const [filterSegment, setFilterSegment] = React.useState("all")
  const [filterTier, setFilterTier] = React.useState("all")
  const [searchTerm, setSearchTerm] = React.useState("")

  const [form, setForm] = React.useState({
    firstName: "", lastName: "", email: "", phone: "", lineId: "",
    gender: "", dateOfBirth: "", address: "", segmentId: "", notes: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [custRes, segRes] = await Promise.all([
      crmCustomerApi.list({
        segmentId: filterSegment !== "all" ? filterSegment : undefined,
        tier: filterTier !== "all" ? filterTier : undefined,
        search: searchTerm || undefined,
      }),
      crmSegmentApi.list(),
    ])
    if (custRes.data) setCustomers(custRes.data)
    if (segRes.data) setSegments(segRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterSegment, filterTier])

  const handleSearch = () => fetchData()

  const resetForm = () => {
    setForm({ firstName: "", lastName: "", email: "", phone: "", lineId: "", gender: "", dateOfBirth: "", address: "", segmentId: "", notes: "" })
    setEditing(null)
  }

  const handleCreate = () => { resetForm(); setShowDialog(true) }

  const handleEdit = (c: CrmCustomer) => {
    setEditing(c)
    setForm({
      firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, lineId: c.lineId,
      gender: c.gender, dateOfBirth: c.dateOfBirth, address: c.address, segmentId: c.segmentId || "", notes: c.notes,
    })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.firstName) { toast.error("กรุณากรอกชื่อ"); return }
    const data = {
      firstName: form.firstName, lastName: form.lastName, email: form.email, phone: form.phone,
      lineId: form.lineId, gender: form.gender === "none" ? "" : form.gender,
      dateOfBirth: form.dateOfBirth, address: form.address,
      segmentId: form.segmentId === "none" ? "" : form.segmentId, notes: form.notes,
    }
    if (editing) {
      const res = await crmCustomerApi.update(editing.id, data)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขข้อมูลลูกค้าสำเร็จ")
    } else {
      const res = await crmCustomerApi.create(data)
      if (res.error) { toast.error("เพิ่มลูกค้าไม่สำเร็จ"); return }
      toast.success("เพิ่มลูกค้าสำเร็จ")
    }
    setShowDialog(false); resetForm(); fetchData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm("ต้องการลบลูกค้านี้?")) return
    const res = await crmCustomerApi.delete(id)
    if (res.error) { toast.error("ลบไม่สำเร็จ"); return }
    toast.success("ลบลูกค้าสำเร็จ"); fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  const totalCLV = customers.reduce((s, c) => s + c.lifetimeValue, 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ลูกค้า CRM</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ลูกค้า CRM</h1>
            <p className="text-muted-foreground">{customers.length} ราย · CLV รวม {formatPrice(totalCLV)}</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มลูกค้า</Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ค้นหาชื่อ / โทร / อีเมล / รหัส..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()} className="pl-9" />
          </div>
          <Select value={filterSegment} onValueChange={setFilterSegment}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="กลุ่ม" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกกลุ่ม</SelectItem>
              {segments.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={filterTier} onValueChange={setFilterTier}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="ระดับ" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกระดับ</SelectItem>
              <SelectItem value="normal">ทั่วไป</SelectItem>
              <SelectItem value="silver">Silver</SelectItem>
              <SelectItem value="gold">Gold</SelectItem>
              <SelectItem value="platinum">Platinum</SelectItem>
              <SelectItem value="vip">VIP</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : customers.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีข้อมูลลูกค้า</div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">ลูกค้า</th>
                  <th className="text-left p-3">ติดต่อ</th>
                  <th className="text-left p-3">กลุ่ม</th>
                  <th className="text-center p-3">ระดับ</th>
                  <th className="text-right p-3">แต้ม</th>
                  <th className="text-right p-3">ยอดใช้จ่าย</th>
                  <th className="text-right p-3">CLV</th>
                  <th className="text-center p-3">เข้าใช้</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="p-3">
                      <Link href={`/crm-customers/${c.id}`} className="hover:underline">
                        <p className="font-medium">{c.firstName} {c.lastName}</p>
                        <p className="text-xs text-muted-foreground">{c.code}</p>
                      </Link>
                      {c.tags && c.tags.length > 0 && (
                        <div className="flex gap-1 mt-1 flex-wrap">
                          {c.tags.map(t => <Badge key={t} variant="outline" className="text-xs">{t}</Badge>)}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-xs">
                      {c.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" /> {c.phone}</div>}
                      {c.email && <div className="flex items-center gap-1"><Mail className="h-3 w-3" /> {c.email}</div>}
                    </td>
                    <td className="p-3">
                      {c.segmentName ? <Badge variant="secondary" className="text-xs">{c.segmentName}</Badge> : <span className="text-muted-foreground">-</span>}
                    </td>
                    <td className="p-3 text-center">
                      <Badge className={tierColors[c.loyaltyTier] || tierColors.normal}>
                        {tierLabels[c.loyaltyTier] || c.loyaltyTier}
                      </Badge>
                    </td>
                    <td className="p-3 text-right font-semibold">{formatNum(c.loyaltyPoints)}</td>
                    <td className="p-3 text-right">{formatPrice(c.totalSpent)}</td>
                    <td className="p-3 text-right font-semibold text-green-600">{formatPrice(c.lifetimeValue)}</td>
                    <td className="p-3 text-center text-xs text-muted-foreground">{c.totalVisits} ครั้ง</td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(c)}><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "แก้ไขข้อมูลลูกค้า" : "เพิ่มลูกค้าใหม่"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>ชื่อ *</Label>
                <Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} placeholder="ชื่อ" />
              </div>
              <div>
                <Label>นามสกุล</Label>
                <Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} placeholder="นามสกุล" />
              </div>
              <div>
                <Label>โทรศัพท์</Label>
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="08x-xxx-xxxx" />
              </div>
              <div>
                <Label>อีเมล</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" />
              </div>
              <div>
                <Label>LINE ID</Label>
                <Input value={form.lineId} onChange={(e) => setForm({ ...form, lineId: e.target.value })} placeholder="LINE ID" />
              </div>
              <div>
                <Label>เพศ</Label>
                <Select value={form.gender || "none"} onValueChange={(v) => setForm({ ...form, gender: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกเพศ" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุ</SelectItem>
                    <SelectItem value="male">ชาย</SelectItem>
                    <SelectItem value="female">หญิง</SelectItem>
                    <SelectItem value="other">อื่นๆ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>วันเกิด</Label>
                <Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
              </div>
              <div>
                <Label>กลุ่มลูกค้า</Label>
                <Select value={form.segmentId || "none"} onValueChange={(v) => setForm({ ...form, segmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกกลุ่ม" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">ไม่ระบุ</SelectItem>
                    {segments.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>ที่อยู่</Label>
                <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} rows={2} />
              </div>
              <div className="col-span-2">
                <Label>หมายเหตุ</Label>
                <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "เพิ่มลูกค้า"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
