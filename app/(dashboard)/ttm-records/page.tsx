"use client"

import * as React from "react"
import { Plus, Search, Leaf, FileText } from "lucide-react"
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
  ttmRecordApi, patientApi,
  type TTMRecord, type Patient,
} from "@/lib/api"

const statusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  in_progress: { label: "กำลังตรวจ", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  signed: { label: "ลงนามแล้ว", variant: "outline" },
}

const elementLabel: Record<string, string> = {
  earth: "ธาตุดิน",
  water: "ธาตุน้ำ",
  wind: "ธาตุลม",
  fire: "ธาตุไฟ",
}

export default function TTMRecordsPage() {
  const router = useRouter()
  const [records, setRecords] = React.useState<TTMRecord[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [dateFilter, setDateFilter] = React.useState(new Date().toISOString().split("T")[0])

  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [createForm, setCreateForm] = React.useState({ patientId: "", visitDate: new Date().toISOString().split("T")[0] })

  const fetchData = async () => {
    setIsLoading(true)
    const [rRes, pRes] = await Promise.all([
      ttmRecordApi.list(dateFilter || undefined),
      patientApi.list(),
    ])
    if (rRes.data) setRecords(rRes.data)
    if (pRes.data) setPatients(pRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [dateFilter])

  const handleCreate = async () => {
    if (!createForm.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    setIsSaving(true)
    const res = await ttmRecordApi.create({
      patientId: createForm.patientId,
      visitDate: createForm.visitDate,
    })
    if (res.error) toast.error("สร้างไม่สำเร็จ: " + res.error)
    else {
      toast.success("สร้างเวชระเบียนแพทย์แผนไทยสำเร็จ")
      setShowCreateDialog(false)
      router.push(`/ttm-records/${res.data?.id}`)
    }
    setIsSaving(false)
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>เวชระเบียนแพทย์แผนไทย</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">เวชระเบียนแพทย์แผนไทย</h1>
            <p className="text-muted-foreground">ซักประวัติ ธาตุเจ้าเรือน วินิจฉัย SOAP Note</p>
          </div>
          <Button onClick={() => { setCreateForm({ patientId: "", visitDate: new Date().toISOString().split("T")[0] }); setShowCreateDialog(true) }}>
            <Plus className="h-4 w-4 mr-2" />สร้างเวชระเบียน
          </Button>
        </div>

        <div className="flex items-center gap-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">วันที่ตรวจ</Label>
            <Input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="w-[180px]" />
          </div>
          <Button variant="outline" onClick={() => setDateFilter("")}>ทั้งหมด</Button>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>เลขที่</TableHead>
                <TableHead>คนไข้</TableHead>
                <TableHead>วันที่</TableHead>
                <TableHead>ธาตุเจ้าเรือน</TableHead>
                <TableHead>การวินิจฉัย</TableHead>
                <TableHead>สถานะ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <Leaf className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบเวชระเบียน
                  </TableCell>
                </TableRow>
              ) : (
                records.map((r) => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.push(`/ttm-records/${r.id}`)}>
                    <TableCell className="font-mono text-xs">{r.recordNumber}</TableCell>
                    <TableCell className="font-medium">{r.patientName || "-"}</TableCell>
                    <TableCell>{r.visitDate}</TableCell>
                    <TableCell>{elementLabel[r.dominantElement] || r.dominantElement || "-"}</TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground">{r.diagnosis || "-"}</TableCell>
                    <TableCell><Badge variant={statusLabel[r.status]?.variant || "default"}>{statusLabel[r.status]?.label || r.status}</Badge></TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>สร้างเวชระเบียนแพทย์แผนไทย</DialogTitle>
            <DialogDescription>เลือกคนไข้และวันที่ตรวจ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={createForm.patientId} onValueChange={(v) => setCreateForm({ ...createForm, patientId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกคนไข้" /></SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>วันที่ตรวจ</Label>
              <Input type="date" value={createForm.visitDate} onChange={(e) => setCreateForm({ ...createForm, visitDate: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreate} disabled={isSaving}>{isSaving ? "กำลังสร้าง..." : "สร้าง"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
