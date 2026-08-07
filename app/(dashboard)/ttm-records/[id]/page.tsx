"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Save, Plus, Trash2, Upload, Leaf } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  ttmRecordApi, inboxApi,
  type TTMRecord, type TTMRecordImage,
} from "@/lib/api"

const elementOptions = [
  { value: "earth", label: "ธาตุดิน" },
  { value: "water", label: "ธาตุน้ำ" },
  { value: "wind", label: "ธาตุลม" },
  { value: "fire", label: "ธาตุไฟ" },
]

const statusOptions = [
  { value: "in_progress", label: "กำลังตรวจ" },
  { value: "completed", label: "เสร็จสิ้น" },
  { value: "signed", label: "ลงนามแล้ว" },
]

export default function TTMRecordDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [record, setRecord] = React.useState<TTMRecord | null>(null)
  const [images, setImages] = React.useState<TTMRecordImage[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isUploading, setIsUploading] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [newImageCaption, setNewImageCaption] = React.useState("")

  const [form, setForm] = React.useState({
    chiefComplaint: "",
    presentIllness: "",
    ttmHistory: "{}",
    dominantElement: "",
    ttmSymptoms: "",
    diagnosis: "",
    diseaseGroup: "",
    soapSubjective: "",
    soapObjective: "",
    soapAssessment: "",
    soapPlan: "",
    status: "in_progress",
    notes: "",
  })

  // TTM history sub-fields (stored as JSON)
  const [history, setHistory] = React.useState({
    appetite: "",
    digestion: "",
    bowel: "",
    urination: "",
    sleep: "",
    menstruation: "",
    other: "",
  })

  const fetchRecord = async () => {
    setIsLoading(true)
    const res = await ttmRecordApi.get(id)
    if (res.error) {
      toast.error("โหลดไม่สำเร็จ: " + res.error)
      setIsLoading(false)
      return
    }
    const r = res.data!
    setRecord(r)
    setImages(r.images || [])
    setForm({
      chiefComplaint: r.chiefComplaint,
      presentIllness: r.presentIllness,
      ttmHistory: r.ttmHistory || "{}",
      dominantElement: r.dominantElement,
      ttmSymptoms: r.ttmSymptoms,
      diagnosis: r.diagnosis,
      diseaseGroup: r.diseaseGroup,
      soapSubjective: r.soapSubjective,
      soapObjective: r.soapObjective,
      soapAssessment: r.soapAssessment,
      soapPlan: r.soapPlan,
      status: r.status,
      notes: r.notes,
    })
    try {
      const parsed = JSON.parse(r.ttmHistory || "{}")
      setHistory({
        appetite: parsed.appetite || "",
        digestion: parsed.digestion || "",
        bowel: parsed.bowel || "",
        urination: parsed.urination || "",
        sleep: parsed.sleep || "",
        menstruation: parsed.menstruation || "",
        other: parsed.other || "",
      })
    } catch { /* keep defaults */ }
    setIsLoading(false)
  }

  React.useEffect(() => { fetchRecord() }, [id])

  const handleSave = async () => {
    setIsSaving(true)
    const ttmHistory = JSON.stringify(history)
    const res = await ttmRecordApi.update(id, { ...form, ttmHistory })
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else toast.success("บันทึกสำเร็จ")
    setIsSaving(false)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) { toast.error("กรุณาเลือกไฟล์รูปภาพ"); return }
    if (file.size > 10 * 1024 * 1024) { toast.error("ไฟล์ใหญ่เกินไป (สูงสุด 10MB)"); return }
    setIsUploading(true)
    const uploadRes = await inboxApi.uploadImage(file)
    if (uploadRes.error || !uploadRes.data?.url) {
      toast.error("อัพโหลดไม่สำเร็จ: " + uploadRes.error)
      setIsUploading(false)
      return
    }
    const addRes = await ttmRecordApi.addImage(id, { imageUrl: uploadRes.data.url, caption: newImageCaption })
    if (addRes.error) toast.error("เพิ่มรูปไม่สำเร็จ: " + addRes.error)
    else {
      toast.success("เพิ่มรูปสำเร็จ")
      setNewImageCaption("")
      const imgRes = await ttmRecordApi.listImages(id)
      if (imgRes.data) setImages(imgRes.data)
    }
    setIsUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleDeleteImage = async (imageId: string) => {
    const res = await ttmRecordApi.deleteImage(id, imageId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else {
      toast.success("ลบรูปสำเร็จ")
      setImages(images.filter((img) => img.id !== imageId))
    }
  }

  if (isLoading) {
    return (
      <div className="flex h-full flex-col overflow-y-auto">
        <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>เวชระเบียนแพทย์แผนไทย</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
        </header>
        <div className="p-6">กำลังโหลด...</div>
      </div>
    )
  }

  if (!record) {
    return <div className="p-6">ไม่พบเวชระเบียน</div>
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Button variant="ghost" size="icon" onClick={() => router.push("/ttm-records")}><ArrowLeft className="h-4 w-4" /></Button>
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>เวชระเบียน {record.recordNumber}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6 max-w-4xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Leaf className="h-5 w-5 sm:h-6 sm:w-6 text-green-600 shrink-0" />
              <span className="truncate">เวชระเบียนแพทย์แผนไทย</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground truncate">{record.recordNumber} • {record.patientName} • {record.visitDate}</p>
          </div>
          <Button onClick={handleSave} disabled={isSaving} className="shrink-0 w-full sm:w-auto">
            <Save className="h-4 w-4 mr-2" />{isSaving ? "กำลังบันทึก..." : "บันทึก"}
          </Button>
        </div>

        {/* ซักประวัติตามแนวแพทย์แผนไทย */}
        <Card>
          <CardHeader><CardTitle>1. ซักประวัติตามแนวแพทย์แผนไทย</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>อาการสำคัญ (Chief Complaint)</Label>
              <Textarea value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>ประวัติปัจจุบัน (Present Illness)</Label>
              <Textarea value={form.presentIllness} onChange={(e) => setForm({ ...form, presentIllness: e.target.value })} rows={3} />
            </div>

            <Separator />
            <Label className="text-sm font-medium">ประวัติธาตุเจ้าเรือน / สิ่งขับถ่าย</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">ความอยากอาหาร</Label>
                <Input value={history.appetite} onChange={(e) => setHistory({ ...history, appetite: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">การย่อย</Label>
                <Input value={history.digestion} onChange={(e) => setHistory({ ...history, digestion: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">การขับถ่าย</Label>
                <Input value={history.bowel} onChange={(e) => setHistory({ ...history, bowel: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">การปัสสาวะ</Label>
                <Input value={history.urination} onChange={(e) => setHistory({ ...history, urination: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">การนอน</Label>
                <Input value={history.sleep} onChange={(e) => setHistory({ ...history, sleep: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">ประจำเดือน (หญิง)</Label>
                <Input value={history.menstruation} onChange={(e) => setHistory({ ...history, menstruation: e.target.value })} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs text-muted-foreground">อื่นๆ</Label>
                <Input value={history.other} onChange={(e) => setHistory({ ...history, other: e.target.value })} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ธาตุเจ้าเรือน */}
        <Card>
          <CardHeader><CardTitle>2. บันทึกธาตุเจ้าเรือน</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ธาตุเจ้าเรือน</Label>
                <Select value={form.dominantElement} onValueChange={(v) => setForm({ ...form, dominantElement: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกธาตุ" /></SelectTrigger>
                  <SelectContent>
                    {elementOptions.map((el) => (
                      <SelectItem key={el.value} value={el.value}>{el.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>กลุ่มโรค</Label>
                <Input value={form.diseaseGroup} onChange={(e) => setForm({ ...form, diseaseGroup: e.target.value })} placeholder="เช่น โรคลม, โรคเสมหะ" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>บันทึกอาการตามหลักแพทย์แผนไทย</Label>
              <Textarea value={form.ttmSymptoms} onChange={(e) => setForm({ ...form, ttmSymptoms: e.target.value })} rows={3} placeholder="อาการตามธาตุ ตามวาตะ ปิตตะ เสมหะ" />
            </div>
          </CardContent>
        </Card>

        {/* วินิจฉัย */}
        <Card>
          <CardHeader><CardTitle>3. วินิจฉัยโรค / กลุ่มอาการ</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>การวินิจฉัย</Label>
              <Textarea value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* SOAP Note */}
        <Card>
          <CardHeader><CardTitle>4. SOAP Note สำหรับแพทย์แผนไทย</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>S - Subjective</Label>
              <Textarea value={form.soapSubjective} onChange={(e) => setForm({ ...form, soapSubjective: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>O - Objective</Label>
              <Textarea value={form.soapObjective} onChange={(e) => setForm({ ...form, soapObjective: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>A - Assessment</Label>
              <Textarea value={form.soapAssessment} onChange={(e) => setForm({ ...form, soapAssessment: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>P - Plan</Label>
              <Textarea value={form.soapPlan} onChange={(e) => setForm({ ...form, soapPlan: e.target.value })} rows={2} />
            </div>
          </CardContent>
        </Card>

        {/* แนบรูปตำแหน่งอาการ */}
        <Card>
          <CardHeader><CardTitle>5. แนบรูปตำแหน่งอาการ</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
              <div className="flex-1 space-y-1">
                <Label className="text-xs text-muted-foreground">คำอธิบายรูป</Label>
                <Input value={newImageCaption} onChange={(e) => setNewImageCaption(e.target.value)} placeholder="เช่น ตำแหน่งปวดหลัง" />
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="w-full sm:w-auto shrink-0">
                <Upload className="h-4 w-4 mr-2" />{isUploading ? "กำลังอัพโหลด..." : "อัพโหลดรูป"}
              </Button>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                {images.map((img) => (
                  <div key={img.id} className="relative group border rounded-lg overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img.imageUrl} alt={img.caption} className="w-full h-32 object-cover" />
                    {img.caption && <p className="text-xs p-2 text-muted-foreground truncate">{img.caption}</p>}
                    <Button
                      variant="destructive" size="icon" className="absolute top-1 right-1 h-6 w-6 opacity-0 group-hover:opacity-100"
                      onClick={() => handleDeleteImage(img.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">ยังไม่มีรูปแนบ</p>
            )}
          </CardContent>
        </Card>

        {/* หมายเหตุและสถานะ */}
        <Card>
          <CardHeader><CardTitle>หมายเหตุและสถานะ</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>สถานะ</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {statusOptions.map((s) => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end pt-2">
          <Button onClick={handleSave} disabled={isSaving} size="lg" className="w-full sm:w-auto">
            <Save className="h-4 w-4 mr-2" />{isSaving ? "กำลังบันทึก..." : "บันทึกทั้งหมด"}
          </Button>
        </div>
      </div>
    </div>
  )
}
