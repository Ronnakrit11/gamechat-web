"use client"

import * as React from "react"
import { Plus, Eye, Wrench } from "lucide-react"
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
import { serviceJobApi, carApi, carCustomerApi, carPartApi, type ServiceJob, type Car, type CarCustomer, type CarPart } from "@/lib/api"

const jobTypeMap: Record<string, string> = { paint_shop: "อู่สี", repair: "ซ่อม", body_repair: "ซ่อมตัวถัง", detailing: "ขัดเคลือบ", inspection: "ตรวจสภาพ", other: "อื่นๆ" }
const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: "รอดำเนินการ", color: "bg-yellow-100 text-yellow-700" },
  in_progress: { label: "กำลังทำ", color: "bg-blue-100 text-blue-700" },
  waiting_parts: { label: "รออะไหล่", color: "bg-orange-100 text-orange-700" },
  completed: { label: "เสร็จ", color: "bg-green-100 text-green-700" },
  delivered: { label: "ส่งมอบแล้ว", color: "bg-purple-100 text-purple-700" },
  cancelled: { label: "ยกเลิก", color: "bg-red-100 text-red-700" },
}

export default function ServiceJobsPage() {
  const [jobs, setJobs] = React.useState<ServiceJob[]>([])
  const [cars, setCars] = React.useState<Car[]>([])
  const [customers, setCustomers] = React.useState<CarCustomer[]>([])
  const [parts, setParts] = React.useState<CarPart[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [showDetailDialog, setShowDetailDialog] = React.useState(false)
  const [selectedJob, setSelectedJob] = React.useState<ServiceJob | null>(null)
  const [filterStatus, setFilterStatus] = React.useState("all")
  const [filterType, setFilterType] = React.useState("all")

  const emptyForm = { carId: "", customerId: "", jobType: "repair", title: "", description: "", externalPlate: "", externalBrand: "", externalModel: "", estimatedPrice: "", notes: "" }
  const [form, setForm] = React.useState(emptyForm)
  const [itemForm, setItemForm] = React.useState({ partId: "", partName: "", quantity: "1", unitPrice: "", isLabor: false })
  const [statusNote, setStatusNote] = React.useState("")

  const fetchData = async () => {
    setIsLoading(true)
    const [jRes, cRes, cuRes, pRes] = await Promise.all([
      serviceJobApi.list({ status: filterStatus !== "all" ? filterStatus : undefined, jobType: filterType !== "all" ? filterType : undefined }),
      carApi.list(),
      carCustomerApi.list(),
      carPartApi.list(),
    ])
    if (jRes.data) setJobs(jRes.data)
    if (cRes.data) setCars(cRes.data)
    if (cuRes.data) setCustomers(cuRes.data)
    if (pRes.data) setParts(pRes.data)
    setIsLoading(false)
  }
  React.useEffect(() => { fetchData() }, [filterStatus, filterType])

  const handleCreate = () => { setForm(emptyForm); setShowCreateDialog(true) }

  const handleSaveJob = async () => {
    if (!form.title) { toast.error("กรุณากรอกชื่องาน"); return }
    const data = { ...form, estimatedPrice: parseFloat(form.estimatedPrice) || 0, carId: form.carId === "none" ? "" : form.carId, customerId: form.customerId === "none" ? "" : form.customerId }
    const res = await serviceJobApi.create(data)
    if (res.error) { toast.error(res.error); return }
    toast.success("สร้างงานสำเร็จ")
    setShowCreateDialog(false); fetchData()
  }

  const handleViewDetail = async (id: string) => {
    const res = await serviceJobApi.get(id)
    if (res.data) { setSelectedJob(res.data); setShowDetailDialog(true) }
  }

  const handleStatusChange = async (status: string) => {
    if (!selectedJob) return
    await serviceJobApi.updateStatus(selectedJob.id, status, statusNote)
    toast.success("อัปเดตสถานะสำเร็จ")
    setStatusNote("")
    const res = await serviceJobApi.get(selectedJob.id)
    if (res.data) setSelectedJob(res.data)
    fetchData()
  }

  const handleAddItem = async () => {
    if (!selectedJob) return
    if (!itemForm.partName && !itemForm.partId) { toast.error("กรุณาเลือกอะไหล่หรือกรอกชื่อ"); return }
    const data = { partId: itemForm.partId === "none" ? "" : itemForm.partId, partName: itemForm.partName, quantity: parseFloat(itemForm.quantity) || 1, unitPrice: parseFloat(itemForm.unitPrice) || 0, isLabor: itemForm.isLabor }
    await serviceJobApi.addItem(selectedJob.id, data)
    toast.success("เพิ่มรายการสำเร็จ")
    setItemForm({ partId: "", partName: "", quantity: "1", unitPrice: "", isLabor: false })
    const res = await serviceJobApi.get(selectedJob.id)
    if (res.data) setSelectedJob(res.data)
    fetchData()
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!selectedJob) return
    await serviceJobApi.deleteItem(selectedJob.id, itemId)
    toast.success("ลบรายการสำเร็จ")
    const res = await serviceJobApi.get(selectedJob.id)
    if (res.data) setSelectedJob(res.data)
  }

  const handlePartSelect = (partId: string) => {
    const p = parts.find(x => x.id === partId)
    setItemForm({ ...itemForm, partId, partName: p?.name || "", unitPrice: p?.sellingPrice?.toString() || itemForm.unitPrice })
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatDateTime = (d: string | null) => {
    if (!d) return "-"
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d || "-" }
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>งานซ่อม / อู่สี</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">งานซ่อม / อู่สี / ศูนย์ซ่อม</h1>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> สร้างงาน</Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterStatus === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("all")}>ทั้งหมด</Button>
          {Object.entries(statusMap).map(([k, v]) => <Button key={k} variant={filterStatus === k ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(k)}>{v.label}</Button>)}
          <div className="ml-auto">
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกประเภท</SelectItem>
                {Object.entries(jobTypeMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
        {isLoading ? <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div> : jobs.length === 0 ? <div className="text-center py-12 text-muted-foreground">ไม่มีงาน</div> : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50"><tr><th className="text-left p-3">เลขงาน</th><th className="text-left p-3">ประเภท</th><th className="text-left p-3">ชื่องาน</th><th className="text-left p-3">รถ/ทะเบียน</th><th className="text-left p-3">ลูกค้า</th><th className="text-right p-3">ราคาประเมิน</th><th className="text-right p-3">ราคาจริง</th><th className="text-center p-3">สถานะ</th><th className="text-right p-3">จัดการ</th></tr></thead>
              <tbody>
                {jobs.map(j => (
                  <tr key={j.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-mono text-xs">{j.jobNumber}</td>
                    <td className="p-3"><Badge variant="outline">{jobTypeMap[j.jobType] || j.jobType}</Badge></td>
                    <td className="p-3 font-medium">{j.title}</td>
                    <td className="p-3">{j.carName || j.externalBrand ? `${j.externalBrand} ${j.externalModel}` : "-"}{j.externalPlate && <span className="text-xs ml-1 text-muted-foreground">({j.externalPlate})</span>}</td>
                    <td className="p-3">{j.customerName || "-"}</td>
                    <td className="p-3 text-right text-muted-foreground">{formatPrice(j.estimatedPrice)}</td>
                    <td className="p-3 text-right font-bold">{formatPrice(j.actualPrice)}</td>
                    <td className="p-3 text-center"><Badge className={statusMap[j.status]?.color || ""}>{statusMap[j.status]?.label || j.status}</Badge></td>
                    <td className="p-3 text-right"><Button variant="ghost" size="sm" onClick={() => handleViewDetail(j.id)}><Eye className="h-4 w-4 mr-1" /> ดู</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Job Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>สร้างงานซ่อม/อู่สี</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>ประเภทงาน</Label>
                <Select value={form.jobType} onValueChange={v => setForm({ ...form, jobType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(jobTypeMap).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>ราคาประเมิน</Label><Input type="number" value={form.estimatedPrice} onChange={e => setForm({ ...form, estimatedPrice: e.target.value })} /></div>
            </div>
            <div><Label>ชื่องาน *</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="เช่น ทำสีรอบคัน" /></div>
            <div><Label>รถในสต็อก (ถ้ามี)</Label>
              <Select value={form.carId || "none"} onValueChange={v => setForm({ ...form, carId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่มี / รถภายนอก</SelectItem>
                  {cars.map(c => <SelectItem key={c.id} value={c.id}>{c.brand} {c.model} — {c.licensePlate || "ไม่มีทะเบียน"}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div><Label>ทะเบียน(นอก)</Label><Input value={form.externalPlate} onChange={e => setForm({ ...form, externalPlate: e.target.value })} /></div>
              <div><Label>ยี่ห้อ(นอก)</Label><Input value={form.externalBrand} onChange={e => setForm({ ...form, externalBrand: e.target.value })} /></div>
              <div><Label>รุ่น(นอก)</Label><Input value={form.externalModel} onChange={e => setForm({ ...form, externalModel: e.target.value })} /></div>
            </div>
            <div><Label>ลูกค้า</Label>
              <Select value={form.customerId || "none"} onValueChange={v => setForm({ ...form, customerId: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>รายละเอียด</Label><Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveJob}>สร้างงาน</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Job Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>งาน {selectedJob?.jobNumber} — {selectedJob?.title}</DialogTitle></DialogHeader>
          {selectedJob && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-muted-foreground">ประเภท:</span> <Badge variant="outline">{jobTypeMap[selectedJob.jobType]}</Badge></div>
                <div><span className="text-muted-foreground">สถานะ:</span> <Badge className={statusMap[selectedJob.status]?.color}>{statusMap[selectedJob.status]?.label}</Badge></div>
                <div><span className="text-muted-foreground">ลูกค้า:</span> {selectedJob.customerName || "-"}</div>
                <div><span className="text-muted-foreground">รถ:</span> {selectedJob.carName || `${selectedJob.externalBrand} ${selectedJob.externalModel}`} {selectedJob.externalPlate && `(${selectedJob.externalPlate})`}</div>
                <div><span className="text-muted-foreground">ราคาประเมิน:</span> {formatPrice(selectedJob.estimatedPrice)}</div>
                <div><span className="text-muted-foreground">ราคาจริง:</span> <strong className="text-green-600">{formatPrice(selectedJob.actualPrice)}</strong></div>
              </div>

              {/* Status Change */}
              {!["completed", "delivered", "cancelled"].includes(selectedJob.status) && (
                <div className="border rounded-lg p-3 space-y-2">
                  <Label className="text-sm font-semibold">เปลี่ยนสถานะ</Label>
                  <div className="flex gap-2 flex-wrap">
                    <Input placeholder="หมายเหตุ..." value={statusNote} onChange={e => setStatusNote(e.target.value)} className="flex-1" />
                    {selectedJob.status === "pending" && <Button size="sm" onClick={() => handleStatusChange("in_progress")}>เริ่มทำ</Button>}
                    {selectedJob.status === "in_progress" && <><Button size="sm" variant="outline" onClick={() => handleStatusChange("waiting_parts")}>รออะไหล่</Button><Button size="sm" onClick={() => handleStatusChange("completed")}>เสร็จ</Button></>}
                    {selectedJob.status === "waiting_parts" && <Button size="sm" onClick={() => handleStatusChange("in_progress")}>กลับมาทำ</Button>}
                    {selectedJob.status === "completed" && <Button size="sm" onClick={() => handleStatusChange("delivered")}>ส่งมอบ</Button>}
                    <Button size="sm" variant="destructive" onClick={() => handleStatusChange("cancelled")}>ยกเลิก</Button>
                  </div>
                </div>
              )}

              {/* Items */}
              <div className="border rounded-lg p-3 space-y-2">
                <Label className="text-sm font-semibold">รายการอะไหล่ / ค่าแรง</Label>
                {selectedJob.items && selectedJob.items.length > 0 ? (
                  <table className="w-full text-sm">
                    <thead><tr><th className="text-left p-1">รายการ</th><th className="text-right p-1">จำนวน</th><th className="text-right p-1">ราคา/หน่วย</th><th className="text-right p-1">รวม</th><th></th></tr></thead>
                    <tbody>
                      {selectedJob.items.map(item => (
                        <tr key={item.id} className="border-t">
                          <td className="p-1">{item.partName} {item.isLabor && <Badge variant="secondary" className="ml-1 text-xs">ค่าแรง</Badge>}</td>
                          <td className="p-1 text-right">{item.quantity}</td>
                          <td className="p-1 text-right">{formatPrice(item.unitPrice)}</td>
                          <td className="p-1 text-right font-semibold">{formatPrice(item.totalPrice)}</td>
                          <td className="p-1 text-right"><Button variant="ghost" size="sm" className="text-destructive h-6 text-xs" onClick={() => handleDeleteItem(item.id)}>ลบ</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : <p className="text-muted-foreground text-xs">ยังไม่มีรายการ</p>}

                <div className="grid grid-cols-12 gap-2 items-end pt-2 border-t">
                  <div className="col-span-4">
                    <Label className="text-xs">อะไหล่</Label>
                    <Select value={itemForm.partId || "none"} onValueChange={handlePartSelect}>
                      <SelectTrigger className="text-xs"><SelectValue placeholder="เลือก" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">กรอกเอง</SelectItem>
                        {parts.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (คงเหลือ {p.currentStock})</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="col-span-2"><Label className="text-xs">ชื่อรายการ</Label><Input className="text-xs" value={itemForm.partName} onChange={e => setItemForm({ ...itemForm, partName: e.target.value })} /></div>
                  <div className="col-span-1"><Label className="text-xs">จำนวน</Label><Input type="number" className="text-xs" value={itemForm.quantity} onChange={e => setItemForm({ ...itemForm, quantity: e.target.value })} /></div>
                  <div className="col-span-2"><Label className="text-xs">ราคา/หน่วย</Label><Input type="number" className="text-xs" value={itemForm.unitPrice} onChange={e => setItemForm({ ...itemForm, unitPrice: e.target.value })} /></div>
                  <div className="col-span-1 flex items-center gap-1"><input type="checkbox" checked={itemForm.isLabor} onChange={e => setItemForm({ ...itemForm, isLabor: e.target.checked })} /><span className="text-xs">ค่าแรง</span></div>
                  <div className="col-span-2"><Button size="sm" className="w-full" onClick={handleAddItem}><Plus className="h-3 w-3 mr-1" />เพิ่ม</Button></div>
                </div>
              </div>

              {/* Logs */}
              {selectedJob.logs && selectedJob.logs.length > 0 && (
                <div className="border rounded-lg p-3 space-y-2">
                  <Label className="text-sm font-semibold">ประวัติสถานะ</Label>
                  <div className="space-y-1">
                    {selectedJob.logs.map(log => (
                      <div key={log.id} className="flex justify-between text-xs border-b py-1">
                        <span><Badge className={statusMap[log.status]?.color || ""} variant="outline">{statusMap[log.status]?.label || log.status}</Badge> {log.note && <span className="ml-2 text-muted-foreground">{log.note}</span>}</span>
                        <span className="text-muted-foreground">{formatDateTime(log.createdAt)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
