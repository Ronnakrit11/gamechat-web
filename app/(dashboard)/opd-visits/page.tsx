"use client"

import * as React from "react"
import { Plus, Search, FileText, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  opdVisitApi, patientApi, doctorApi,
  type OPDVisit, type Patient, type Doctor,
} from "@/lib/api"

const statusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  in_progress: { label: "กำลังตรวจ", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  signed: { label: "ลงนามแล้ว", variant: "outline" },
}

export default function OPDVisitsPage() {
  const router = useRouter()
  const [visits, setVisits] = React.useState<OPDVisit[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [dateFilter, setDateFilter] = React.useState(new Date().toISOString().split("T")[0])
  const [statusFilter, setStatusFilter] = React.useState("")

  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [createForm, setCreateForm] = React.useState({ patientId: "", doctorId: "", visitType: "new" })

  const fetchData = async () => {
    setIsLoading(true)
    const [vRes, pRes, dRes] = await Promise.all([
      opdVisitApi.list({ date: dateFilter, status: statusFilter || undefined }),
      patientApi.list(),
      doctorApi.list(),
    ])
    if (vRes.data) setVisits(vRes.data)
    if (pRes.data) setPatients(pRes.data)
    if (dRes.data) setDoctors(dRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [dateFilter, statusFilter])

  const handleCreate = async () => {
    if (!createForm.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    setIsSaving(true)
    const res = await opdVisitApi.create({
      patientId: createForm.patientId,
      doctorId: createForm.doctorId,
      visitType: createForm.visitType,
      visitDate: dateFilter,
    })
    if (res.error) toast.error("สร้างไม่สำเร็จ: " + res.error)
    else {
      toast.success("สร้าง OPD Visit สำเร็จ")
      setShowCreateDialog(false)
      router.push(`/opd-visits/${res.data?.id}`)
    }
    setIsSaving(false)
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>OPD วันนี้</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">OPD วันนี้</h1>
            <p className="text-sm text-muted-foreground">รายการเวชระเบียน OPD</p>
          </div>
          <Button onClick={() => {
            setCreateForm({ patientId: "", doctorId: "", visitType: "new" })
            setShowCreateDialog(true)
          }}>
            <Plus className="h-4 w-4 mr-2" />เปิด OPD Visit
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="w-48" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="ทุกสถานะ" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกสถานะ</SelectItem>
              <SelectItem value="in_progress">กำลังตรวจ</SelectItem>
              <SelectItem value="completed">เสร็จสิ้น</SelectItem>
              <SelectItem value="signed">ลงนามแล้ว</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="outline">{visits.length} รายการ</Badge>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-32">เลข Visit</TableHead>
                <TableHead>คนไข้</TableHead>
                <TableHead>แพทย์</TableHead>
                <TableHead>ประเภท</TableHead>
                <TableHead>อาการ</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="text-right">ค่ามือ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">กำลังโหลด...</TableCell></TableRow>
              ) : visits.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">ไม่มีรายการ OPD</TableCell></TableRow>
              ) : visits.map((v) => {
                const st = statusLabel[v.status] || { label: v.status, variant: "outline" as const }
                return (
                  <TableRow key={v.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.push(`/opd-visits/${v.id}`)}>
                    <TableCell className="font-mono text-xs">{v.visitNumber}</TableCell>
                    <TableCell className="font-medium">{v.patientName || "-"}</TableCell>
                    <TableCell>{v.doctorName || "-"}</TableCell>
                    <TableCell><Badge variant="outline">{v.visitType === "follow_up" ? "Follow-up" : "ใหม่"}</Badge></TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm">{v.chiefComplaint || "-"}</TableCell>
                    <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                    <TableCell className="text-right">{v.doctorFee > 0 ? formatPrice(v.doctorFee) : "-"}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เปิด OPD Visit ใหม่</DialogTitle>
            <DialogDescription>เลือกคนไข้และแพทย์</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={createForm.patientId} onValueChange={(v) => setCreateForm({ ...createForm, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map(p => <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName} {p.phone ? `(${p.phone})` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>แพทย์</Label>
              <Select value={createForm.doctorId} onValueChange={(v) => setCreateForm({ ...createForm, doctorId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                <SelectContent>
                  {doctors.filter(d => d.isActive).map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>ประเภท</Label>
              <Select value={createForm.visitType} onValueChange={(v) => setCreateForm({ ...createForm, visitType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">ใหม่</SelectItem>
                  <SelectItem value="follow_up">Follow-up</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreate} disabled={isSaving}>{isSaving ? "กำลังสร้าง..." : "เปิด Visit"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
