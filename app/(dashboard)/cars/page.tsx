"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage } from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { carApi, showroomApi, type Car, type Showroom } from "@/lib/api"

const statusMap: Record<string, { label: string; color: string }> = {
  available: { label: "พร้อมขาย", color: "bg-green-100 text-green-700" },
  reserved: { label: "จองแล้ว", color: "bg-orange-100 text-orange-700" },
  sold: { label: "ขายแล้ว", color: "bg-purple-100 text-purple-700" },
  service: { label: "เข้าซ่อม", color: "bg-yellow-100 text-yellow-700" },
  pending: { label: "รอตรวจ", color: "bg-gray-100 text-gray-700" },
}

export default function CarsPage() {
  const [cars, setCars] = React.useState<Car[]>([])
  const [showrooms, setShowrooms] = React.useState<Showroom[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [editing, setEditing] = React.useState<Car | null>(null)
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [search, setSearch] = React.useState("")

  const emptyForm = { showroomId: "", brand: "", model: "", year: "", color: "", licensePlate: "", vin: "", mileage: "", engineSize: "", fuelType: "", transmission: "", costPrice: "", sellingPrice: "", status: "available", description: "", notes: "" }
  const [form, setForm] = React.useState(emptyForm)

  const fetchData = async () => {
    setIsLoading(true)
    const [cRes, sRes] = await Promise.all([
      carApi.list({ status: filterStatus !== "all" ? filterStatus : undefined, brand: search || undefined }),
      showroomApi.list(),
    ])
    if (cRes.data) setCars(cRes.data)
    if (sRes.data) setShowrooms(sRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [filterStatus])

  const handleSearch = () => fetchData()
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

  const handleDelete = async (id: string) => { if (!confirm("ต้องการลบ?")) return; await carApi.delete(id); toast.success("ลบสำเร็จ"); fetchData() }
  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>รถในสต็อก</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">รถในสต็อก</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> เพิ่มรถ</Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterStatus === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("all")}>ทั้งหมด</Button>
          {Object.entries(statusMap).map(([k, v]) => <Button key={k} variant={filterStatus === k ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(k)}>{v.label}</Button>)}
          <div className="flex gap-1 ml-auto">
            <Input placeholder="ค้นหายี่ห้อ..." value={search} onChange={e => setSearch(e.target.value)} className="w-[200px]" onKeyDown={e => e.key === "Enter" && handleSearch()} />
            <Button variant="outline" size="icon" onClick={handleSearch}><Search className="h-4 w-4" /></Button>
          </div>
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : cars.length === 0 ? <div className="text-center py-12 text-muted-foreground">ไม่พบรถ</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">รถ</th>
                  <th className="text-left p-3">ทะเบียน</th>
                  <th className="text-left p-3">โชว์รูม</th>
                  <th className="text-right p-3">ไมล์</th>
                  <th className="text-right p-3">ราคาทุน</th>
                  <th className="text-right p-3">ราคาขาย</th>
                  <th className="text-center p-3">สถานะ</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {cars.map(c => (
                  <tr key={c.id} className="border-t hover:bg-muted/30">
                    <td className="p-3"><span className="font-bold">{c.brand} {c.model}</span> <span className="text-muted-foreground">({c.year})</span>{c.color && <span className="ml-1 text-xs text-muted-foreground">• {c.color}</span>}</td>
                    <td className="p-3 font-mono">{c.licensePlate || "-"}</td>
                    <td className="p-3 text-muted-foreground">{c.showroomName || "-"}</td>
                    <td className="p-3 text-right">{formatNum(c.mileage)} km</td>
                    <td className="p-3 text-right text-muted-foreground">{formatPrice(c.costPrice)}</td>
                    <td className="p-3 text-right font-bold text-green-600">{formatPrice(c.sellingPrice)}</td>
                    <td className="p-3 text-center"><Badge className={statusMap[c.status]?.color || ""}>{statusMap[c.status]?.label || c.status}</Badge></td>
                    <td className="p-3 text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "แก้ไขรถ" : "เพิ่มรถใหม่"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>ยี่ห้อ *</Label><Input value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} placeholder="Toyota" /></div>
            <div><Label>รุ่น *</Label><Input value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} placeholder="Camry" /></div>
            <div><Label>ปี</Label><Input type="number" value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} placeholder="2024" /></div>
            <div><Label>สี</Label><Input value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} /></div>
            <div><Label>ทะเบียน</Label><Input value={form.licensePlate} onChange={e => setForm({ ...form, licensePlate: e.target.value })} /></div>
            <div><Label>VIN</Label><Input value={form.vin} onChange={e => setForm({ ...form, vin: e.target.value })} /></div>
            <div><Label>เลขไมล์</Label><Input type="number" value={form.mileage} onChange={e => setForm({ ...form, mileage: e.target.value })} /></div>
            <div><Label>เครื่องยนต์</Label><Input value={form.engineSize} onChange={e => setForm({ ...form, engineSize: e.target.value })} placeholder="2.0L" /></div>
            <div><Label>เชื้อเพลิง</Label>
              <Select value={form.fuelType || "none"} onValueChange={v => setForm({ ...form, fuelType: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  <SelectItem value="gasoline">เบนซิน</SelectItem>
                  <SelectItem value="diesel">ดีเซล</SelectItem>
                  <SelectItem value="hybrid">ไฮบริด</SelectItem>
                  <SelectItem value="electric">ไฟฟ้า</SelectItem>
                  <SelectItem value="lpg">LPG</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>เกียร์</Label>
              <Select value={form.transmission || "none"} onValueChange={v => setForm({ ...form, transmission: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  <SelectItem value="auto">ออโต้</SelectItem>
                  <SelectItem value="manual">ธรรมดา</SelectItem>
                  <SelectItem value="cvt">CVT</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>ราคาทุน</Label><Input type="number" value={form.costPrice} onChange={e => setForm({ ...form, costPrice: e.target.value })} /></div>
            <div><Label>ราคาขาย</Label><Input type="number" value={form.sellingPrice} onChange={e => setForm({ ...form, sellingPrice: e.target.value })} /></div>
            <div><Label>โชว์รูม</Label>
              <Select value={form.showroomId || "none"} onValueChange={v => setForm({ ...form, showroomId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {showrooms.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>สถานะ</Label>
              <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(statusMap).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2"><Label>รายละเอียด</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="col-span-2"><Label>หมายเหตุ</Label><Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>{editing ? "บันทึก" : "เพิ่มรถ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
