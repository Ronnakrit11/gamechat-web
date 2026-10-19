"use client"

import * as React from "react"
import { PAYMENT_METHODS } from "@/lib/payment-methods"
import { Plus, Play, Eye, Search } from "lucide-react"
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
import { Progress } from "@/components/ui/progress"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  coursePurchaseApi, courseBundleApi, courseUsageLogApi, patientApi, doctorApi,
  type CoursePurchase, type CourseBundle, type CourseUsageLog,
} from "@/lib/api"

interface PatientOption { id: string; firstName: string; lastName: string }
interface DoctorOption { id: string; name: string }

const statusLabels: Record<string, string> = { active: "ใช้งาน", completed: "ครบแล้ว", expired: "หมดอายุ", cancelled: "ยกเลิก" }
const statusColors: Record<string, string> = { active: "bg-green-100 text-green-700", completed: "bg-blue-100 text-blue-700", expired: "bg-gray-100 text-gray-700", cancelled: "bg-red-100 text-red-700" }

export default function CoursePurchasesPage() {
  const [purchases, setPurchases] = React.useState<CoursePurchase[]>([])
  const [bundles, setBundles] = React.useState<CourseBundle[]>([])
  const [patients, setPatients] = React.useState<PatientOption[]>([])
  const [doctors, setDoctors] = React.useState<DoctorOption[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [showUseDialog, setShowUseDialog] = React.useState(false)
  const [showLogsDialog, setShowLogsDialog] = React.useState(false)
  const [selectedPurchase, setSelectedPurchase] = React.useState<CoursePurchase | null>(null)
  const [selectedBundle, setSelectedBundle] = React.useState<CourseBundle | null>(null)
  const [usageLogs, setUsageLogs] = React.useState<CourseUsageLog[]>([])
  const [filterStatus, setFilterStatus] = React.useState("all")

  const [createForm, setCreateForm] = React.useState({ bundleId: "", patientId: "", pricePaid: "", notes: "", paymentMethod: "cash" })
  const [useForm, setUseForm] = React.useState({ bundleItemId: "", doctorId: "", notes: "" })

  const fetchData = async () => {
    setIsLoading(true)
    const [pRes, bRes, patRes, docRes] = await Promise.all([
      coursePurchaseApi.list({ status: filterStatus !== "all" ? filterStatus : undefined }),
      courseBundleApi.list(),
      patientApi.list(),
      doctorApi.list(),
    ])
    if (pRes.data) setPurchases(pRes.data)
    if (bRes.data) setBundles(bRes.data)
    if (patRes.data) setPatients(patRes.data as unknown as PatientOption[])
    if (docRes.data) setDoctors(docRes.data as unknown as DoctorOption[])
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterStatus])

  const handleCreate = () => {
    setCreateForm({ bundleId: "", patientId: "", pricePaid: "", notes: "", paymentMethod: "cash" })
    setShowCreateDialog(true)
  }

  const handleBundleSelect = (bundleId: string) => {
    const b = bundles.find(x => x.id === bundleId)
    setCreateForm({ ...createForm, bundleId, pricePaid: b ? b.sellingPrice.toString() : "" })
  }

  const handleSaveCreate = async () => {
    if (!createForm.bundleId || createForm.bundleId === "none") { toast.error("กรุณาเลือกคอร์ส"); return }
    if (!createForm.patientId || createForm.patientId === "none") { toast.error("กรุณาเลือกลูกค้า"); return }

    const bundle = bundles.find(b => b.id === createForm.bundleId)
    const res = await coursePurchaseApi.create({
      bundleId: createForm.bundleId,
      patientId: createForm.patientId,
      pricePaid: parseFloat(createForm.pricePaid) || 0,
      totalSessions: bundle?.totalSessions || 0,
      notes: createForm.notes,
      paymentMethod: createForm.paymentMethod,
    })
    if (res.error) { toast.error("ซื้อคอร์สไม่สำเร็จ: " + res.error); return }
    toast.success("ซื้อคอร์สสำเร็จ")
    setShowCreateDialog(false); fetchData()
  }

  const handleUse = async (p: CoursePurchase) => {
    setSelectedPurchase(p)
    const bRes = await courseBundleApi.get(p.bundleId)
    if (bRes.data) setSelectedBundle(bRes.data)
    setUseForm({ bundleItemId: "", doctorId: "", notes: "" })
    setShowUseDialog(true)
  }

  const handleSaveUse = async () => {
    if (!selectedPurchase) return
    if (!useForm.bundleItemId || useForm.bundleItemId === "none") { toast.error("กรุณาเลือกบริการ"); return }

    const res = await coursePurchaseApi.use(selectedPurchase.id, {
      bundleItemId: useForm.bundleItemId,
      doctorId: useForm.doctorId === "none" ? undefined : useForm.doctorId || undefined,
      notes: useForm.notes,
    })
    if (res.error) { toast.error(res.error); return }
    toast.success(`ใช้คอร์สสำเร็จ · ค่ามือ ${formatPrice(res.data?.doctorFee || 0)}`)
    setShowUseDialog(false); fetchData()
  }

  const handleViewLogs = async (p: CoursePurchase) => {
    setSelectedPurchase(p)
    const res = await courseUsageLogApi.list({ purchaseId: p.id })
    if (res.data) setUsageLogs(res.data)
    setShowLogsDialog(true)
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatDate = (d: string | null) => {
    if (!d) return "-"
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" }) } catch { return d }
  }
  const formatDateTime = (d: string) => {
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d }
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ซื้อคอร์ส</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ซื้อคอร์ส / ใช้คอร์ส</h1>
            <p className="text-muted-foreground">จัดการการซื้อและใช้คอร์สของลูกค้า</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> ขายคอร์ส</Button>
        </div>

        <div className="flex gap-2">
          <Button variant={filterStatus === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("all")}>ทั้งหมด</Button>
          <Button variant={filterStatus === "active" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("active")}>ใช้งาน</Button>
          <Button variant={filterStatus === "completed" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("completed")}>ครบแล้ว</Button>
          <Button variant={filterStatus === "expired" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("expired")}>หมดอายุ</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : purchases.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการซื้อคอร์ส</div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">เลขที่</th>
                  <th className="text-left p-3">ลูกค้า</th>
                  <th className="text-left p-3">คอร์ส</th>
                  <th className="text-right p-3">ราคา</th>
                  <th className="text-center p-3">ใช้ไป / ทั้งหมด</th>
                  <th className="text-left p-3">สถานะ</th>
                  <th className="text-left p-3">หมดอายุ</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((p) => {
                  const pct = p.totalSessions > 0 ? (p.usedSessions / p.totalSessions) * 100 : 0
                  return (
                    <tr key={p.id} className="border-t hover:bg-muted/30">
                      <td className="p-3 font-mono text-xs">{p.purchaseNumber}</td>
                      <td className="p-3 font-medium">{p.patientName || "-"}</td>
                      <td className="p-3">{p.bundleName || "-"}</td>
                      <td className="p-3 text-right">{formatPrice(p.pricePaid)}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Progress value={pct} className="h-2 flex-1" />
                          <span className="text-xs font-semibold whitespace-nowrap">{p.usedSessions}/{p.totalSessions}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge className={statusColors[p.status] || ""}>{statusLabels[p.status] || p.status}</Badge>
                      </td>
                      <td className="p-3 text-xs text-muted-foreground">{formatDate(p.expiresAt)}</td>
                      <td className="p-3 text-right">
                        <div className="flex justify-end gap-1">
                          {p.status === "active" && (
                            <Button variant="default" size="sm" onClick={() => handleUse(p)}>
                              <Play className="h-4 w-4 mr-1" /> ใช้คอร์ส
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" onClick={() => handleViewLogs(p)}>
                            <Eye className="h-4 w-4 mr-1" /> ประวัติ
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Purchase Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>ขายคอร์สให้ลูกค้า</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>คอร์ส *</Label>
              <Select value={createForm.bundleId || "none"} onValueChange={handleBundleSelect}>
                <SelectTrigger><SelectValue placeholder="เลือกคอร์ส" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกคอร์ส</SelectItem>
                  {bundles.filter(b => b.isActive).map(b => (
                    <SelectItem key={b.id} value={b.id}>{b.name} — {formatPrice(b.sellingPrice)} ({b.totalSessions} ครั้ง)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>ลูกค้า *</Label>
              <Select value={createForm.patientId || "none"} onValueChange={(v) => setCreateForm({ ...createForm, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกลูกค้า" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกลูกค้า</SelectItem>
                  {patients.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>ราคาที่จ่าย (บาท)</Label>
              <Input type="number" value={createForm.pricePaid} onChange={(e) => setCreateForm({ ...createForm, pricePaid: e.target.value })} />
            </div>
            <div>
              <Label>วิธีชำระเงิน</Label>
              <Select value={createForm.paymentMethod} onValueChange={(v) => setCreateForm({ ...createForm, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">ระบบจะบันทึกเป็นรายรับใน ERP ทันที</p>
            </div>
            <div>
              <Label>หมายเหตุ</Label>
              <Textarea value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveCreate}>ขายคอร์ส</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Use Course Dialog */}
      <Dialog open={showUseDialog} onOpenChange={setShowUseDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>ใช้คอร์ส — {selectedPurchase?.bundleName}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">ลูกค้า: <strong>{selectedPurchase?.patientName}</strong> · เหลือ {selectedPurchase?.remainingSessions} ครั้ง</p>
            <div>
              <Label>บริการที่ทำ *</Label>
              <Select value={useForm.bundleItemId || "none"} onValueChange={(v) => setUseForm({ ...useForm, bundleItemId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกบริการ</SelectItem>
                  {selectedBundle?.items?.map(item => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.serviceName} — ค่ามือ {formatPrice(item.doctorFeePerSession)}/{item.doctorFeeType === "percent" ? "%" : "ครั้ง"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>หมอ/ผู้ทำ</Label>
              <Select value={useForm.doctorId || "none"} onValueChange={(v) => setUseForm({ ...useForm, doctorId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกหมอ" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">ไม่ระบุ</SelectItem>
                  {doctors.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>หมายเหตุ</Label>
              <Input value={useForm.notes} onChange={(e) => setUseForm({ ...useForm, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUseDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveUse}>ตัดครั้ง</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Usage Logs Dialog */}
      <Dialog open={showLogsDialog} onOpenChange={setShowLogsDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>ประวัติการใช้คอร์ส — {selectedPurchase?.purchaseNumber}</DialogTitle></DialogHeader>
          {usageLogs.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">ยังไม่มีประวัติการใช้</p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-2">วันที่</th>
                    <th className="text-left p-2">บริการ</th>
                    <th className="text-left p-2">หมอ</th>
                    <th className="text-right p-2">ค่ามือ</th>
                    <th className="text-left p-2">หมายเหตุ</th>
                  </tr>
                </thead>
                <tbody>
                  {usageLogs.map(log => (
                    <tr key={log.id} className="border-t">
                      <td className="p-2 text-xs">{formatDateTime(log.usedAt)}</td>
                      <td className="p-2">{log.serviceName}</td>
                      <td className="p-2">{log.doctorName || "-"}</td>
                      <td className="p-2 text-right font-semibold text-orange-600">{formatPrice(log.doctorFee)}</td>
                      <td className="p-2 text-xs text-muted-foreground">{log.notes || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
