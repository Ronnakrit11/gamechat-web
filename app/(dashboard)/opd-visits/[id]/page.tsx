"use client"

import * as React from "react"
import { PAYMENT_METHODS } from "@/lib/payment-methods"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Save, CheckCircle, Plus, Trash2, FlaskConical, Smile, Stethoscope, ImagePlus } from "lucide-react"
import { VisitPhotos } from "@/components/visit-photos"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbLink,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  opdVisitApi, labResultApi, faceChartApi, doctorApi, clinicServiceApi, allergyAlertApi, patientApi,
  type OPDVisit, type LabResult, type FaceChart, type OPDVisitServiceItem, type Doctor, type ClinicService, type AllergyAlert, type Patient,
} from "@/lib/api"

export default function OPDVisitDetailPage() {
  const params = useParams()
  const router = useRouter()
  const visitId = params.id as string

  const [visit, setVisit] = React.useState<OPDVisit | null>(null)
  const [patient, setPatient] = React.useState<Patient | null>(null)
  const [alerts, setAlerts] = React.useState<AllergyAlert[]>([])
  const [labs, setLabs] = React.useState<LabResult[]>([])
  const [photoCount, setPhotoCount] = React.useState(0)
  const [charts, setCharts] = React.useState<FaceChart[]>([])
  const [visitServices, setVisitServices] = React.useState<OPDVisitServiceItem[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [services, setServices] = React.useState<ClinicService[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  const [form, setForm] = React.useState({
    doctorId: "", visitType: "new",
    chiefComplaint: "", presentIllness: "", physicalExam: "",
    vitalBp: "", vitalHr: 0, vitalTemp: 0, vitalRr: 0, vitalSpO2: 0, vitalWeight: 0, vitalHeight: 0, vitalBmi: 0,
    diagnosis: "", icd10Code: "", treatmentPlan: "", proceduresDone: "", doctorFee: 0, notes: "",
  })

  // Lab dialog
  const [showLabDialog, setShowLabDialog] = React.useState(false)
  const [labForm, setLabForm] = React.useState({ testName: "", testCategory: "lab", result: "", normalRange: "", unit: "", isAbnormal: false, notes: "" })

  // Face chart dialog
  const [showChartDialog, setShowChartDialog] = React.useState(false)
  const [chartForm, setChartForm] = React.useState({ templateType: "face_front", annotationsJson: "[]", notes: "" })

  // Service dialog
  const [showServiceDialog, setShowServiceDialog] = React.useState(false)
  const [serviceForm, setServiceForm] = React.useState({ serviceId: "", serviceName: "", price: 0, doctorFee: 0, doctorFeeType: "fixed", notes: "" })

  const fetchData = async () => {
    setIsLoading(true)
    const [vRes, docRes, svcRes] = await Promise.all([
      opdVisitApi.get(visitId),
      doctorApi.list(),
      clinicServiceApi.list(),
    ])
    if (docRes.data) setDoctors(docRes.data)
    if (svcRes.data) setServices(svcRes.data)

    if (vRes.data) {
      const v = vRes.data
      setVisit(v)
      setForm({
        doctorId: v.doctorId, visitType: v.visitType,
        chiefComplaint: v.chiefComplaint, presentIllness: v.presentIllness, physicalExam: v.physicalExam,
        vitalBp: v.vitalBp, vitalHr: v.vitalHr, vitalTemp: v.vitalTemp, vitalRr: v.vitalRr, vitalSpO2: v.vitalSpO2, vitalWeight: v.vitalWeight, vitalHeight: v.vitalHeight, vitalBmi: v.vitalBmi,
        diagnosis: v.diagnosis, icd10Code: v.icd10Code, treatmentPlan: v.treatmentPlan, proceduresDone: v.proceduresDone, doctorFee: v.doctorFee, notes: v.notes,
      })

      const [labRes, chartRes, svcItemRes, alertRes, patRes] = await Promise.all([
        labResultApi.listByVisit(visitId),
        faceChartApi.listByVisit(visitId),
        opdVisitApi.listServices(visitId),
        allergyAlertApi.list(v.patientId),
        patientApi.get(v.patientId),
      ])
      if (labRes.data) setLabs(labRes.data)
      if (chartRes.data) setCharts(chartRes.data)
      if (svcItemRes.data) setVisitServices(svcItemRes.data)
      if (alertRes.data) setAlerts(alertRes.data)
      if (patRes.data) setPatient(patRes.data)
    }
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [visitId])

  const handleSave = async () => {
    setIsSaving(true)
    const res = await opdVisitApi.update(visitId, form)
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else { toast.success("บันทึกสำเร็จ"); fetchData() }
    setIsSaving(false)
  }

  const [payMethod, setPayMethod] = React.useState("cash")

  const handleComplete = async () => {
    // Persist what's on screen first (e.g. a doctor fee typed but not yet saved)
    const saved = await opdVisitApi.update(visitId, form)
    if (saved.error) { toast.error("บันทึกก่อนปิด Visit ไม่สำเร็จ: " + saved.error); return }
    const res = await opdVisitApi.complete(visitId, { paymentMethod: payMethod })
    if (res.error) toast.error("ปิด Visit ไม่สำเร็จ: " + res.error)
    else {
      toast.success(`ปิด Visit สำเร็จ — บันทึกรายรับแล้ว, ค่ามือหมอค้างจ่าย ${formatPrice(res.data?.doctorFee || 0)}`)
      fetchData()
    }
  }

  const handleAddLab = async () => {
    if (!labForm.testName) { toast.error("กรุณากรอกชื่อ Test"); return }
    setIsSaving(true)
    const res = await labResultApi.create(visitId, { ...labForm, patientId: visit?.patientId })
    if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
    else { toast.success("เพิ่มผล Lab สำเร็จ"); setShowLabDialog(false); fetchData() }
    setIsSaving(false)
  }

  const handleDeleteLab = async (labId: string) => {
    const res = await labResultApi.delete(visitId, labId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบผล Lab สำเร็จ"); fetchData() }
  }

  const handleAddChart = async () => {
    setIsSaving(true)
    const res = await faceChartApi.create(visitId, { ...chartForm, patientId: visit?.patientId })
    if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
    else { toast.success("เพิ่ม Face Chart สำเร็จ"); setShowChartDialog(false); fetchData() }
    setIsSaving(false)
  }

  const handleDeleteChart = async (chartId: string) => {
    const res = await faceChartApi.delete(visitId, chartId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบ Face Chart สำเร็จ"); fetchData() }
  }

  const handleAddService = async () => {
    if (!serviceForm.serviceName && !serviceForm.serviceId) { toast.error("กรุณาเลือกบริการ"); return }
    setIsSaving(true)
    const res = await opdVisitApi.addService(visitId, serviceForm)
    if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
    else { toast.success("เพิ่มบริการสำเร็จ"); setShowServiceDialog(false); fetchData() }
    setIsSaving(false)
  }

  const handleDeleteService = async (itemId: string) => {
    const res = await opdVisitApi.deleteService(visitId, itemId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบบริการสำเร็จ"); fetchData() }
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  const calcBMI = () => {
    if (form.vitalWeight > 0 && form.vitalHeight > 0) {
      const h = form.vitalHeight / 100
      const bmi = parseFloat((form.vitalWeight / (h * h)).toFixed(1))
      setForm({ ...form, vitalBmi: bmi })
    }
  }

  if (isLoading) {
    return (
      <>
        <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
          <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>กำลังโหลด...</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
        </header>
        <div className="flex-1 flex items-center justify-center"><p className="text-muted-foreground">กำลังโหลด...</p></div>
      </>
    )
  }

  if (!visit) {
    return (
      <>
        <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
          <SidebarTrigger className="-ml-1" />
        </header>
        <div className="flex-1 flex items-center justify-center"><p className="text-muted-foreground">ไม่พบข้อมูล Visit</p></div>
      </>
    )
  }

  const isEditable = visit.status === "in_progress"

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="/opd-visits">OPD วันนี้</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{visit.visitNumber}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/opd-visits")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold">{visit.visitNumber}</h1>
                <Badge variant={visit.status === "in_progress" ? "default" : "secondary"}>
                  {visit.status === "in_progress" ? "กำลังตรวจ" : visit.status === "completed" ? "เสร็จสิ้น" : "ลงนามแล้ว"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                คนไข้: <span className="font-medium cursor-pointer text-primary hover:underline" onClick={() => router.push(`/patients/${visit.patientId}`)}>{visit.patientName}</span>
                {" | "}{visit.visitDate}{" | "}{visit.visitType === "follow_up" ? "Follow-up" : "ใหม่"}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            {isEditable && (
              <>
                <Button variant="outline" onClick={handleSave} disabled={isSaving}>
                  <Save className="h-4 w-4 mr-2" />{isSaving ? "กำลังบันทึก..." : "บันทึก"}
                </Button>
                <Select value={payMethod} onValueChange={setPayMethod}>
                  <SelectTrigger className="w-[150px]" title="วิธีรับเงินค่าหัตถการ"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button onClick={handleComplete}>
                  <CheckCircle className="h-4 w-4 mr-2" />ปิด Visit &amp; รับเงิน
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Alerts */}
        {alerts.filter(a => a.isActive).length > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-3">
              <p className="text-sm font-bold text-destructive mb-1">⚠️ แจ้งเตือนสำคัญ</p>
              <div className="flex flex-wrap gap-2">
                {alerts.filter(a => a.isActive).map(a => (
                  <Badge key={a.id} variant={a.severity === "critical" || a.severity === "severe" ? "destructive" : "outline"} className="text-xs">
                    {a.name} ({a.reaction || a.alertType})
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Form Tabs */}
        <Tabs defaultValue="exam" className="space-y-4">
          <TabsList>
            <TabsTrigger value="exam"><Stethoscope className="h-4 w-4 mr-1" />ตรวจร่างกาย</TabsTrigger>
            <TabsTrigger value="photos"><ImagePlus className="h-4 w-4 mr-1" />รูปก่อน/หลัง ({photoCount})</TabsTrigger>
            <TabsTrigger value="services">บริการ ({visitServices.length})</TabsTrigger>
            <TabsTrigger value="labs"><FlaskConical className="h-4 w-4 mr-1" />Lab/X-ray ({labs.length})</TabsTrigger>
            <TabsTrigger value="facechart"><Smile className="h-4 w-4 mr-1" />Face Chart ({charts.length})</TabsTrigger>
          </TabsList>

          {/* Exam Tab — main OPD form */}
          <TabsContent value="exam" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>แพทย์ผู้ตรวจ</Label>
                <Select value={form.doctorId} onValueChange={(v) => setForm({ ...form, doctorId: v })} disabled={!isEditable}>
                  <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                  <SelectContent>
                    {doctors.filter(d => d.isActive).map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ประเภท Visit</Label>
                <Select value={form.visitType} onValueChange={(v) => setForm({ ...form, visitType: v })} disabled={!isEditable}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="new">ใหม่</SelectItem>
                    <SelectItem value="follow_up">Follow-up</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />
            <p className="text-sm font-medium">อาการ / ซักประวัติ</p>
            <div className="space-y-3">
              <div className="space-y-1"><Label>Chief Complaint (อาการสำคัญ)</Label><Textarea value={form.chiefComplaint} onChange={(e) => setForm({ ...form, chiefComplaint: e.target.value })} rows={2} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label>Present Illness (ประวัติปัจจุบัน)</Label><Textarea value={form.presentIllness} onChange={(e) => setForm({ ...form, presentIllness: e.target.value })} rows={2} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label>Physical Exam (ตรวจร่างกาย)</Label><Textarea value={form.physicalExam} onChange={(e) => setForm({ ...form, physicalExam: e.target.value })} rows={2} disabled={!isEditable} /></div>
            </div>

            <Separator />
            <p className="text-sm font-medium">Vital Signs</p>
            <div className="grid grid-cols-4 gap-3">
              <div className="space-y-1"><Label className="text-xs">BP (mmHg)</Label><Input value={form.vitalBp} onChange={(e) => setForm({ ...form, vitalBp: e.target.value })} placeholder="120/80" disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">HR (bpm)</Label><Input type="number" value={form.vitalHr || ""} onChange={(e) => setForm({ ...form, vitalHr: parseInt(e.target.value) || 0 })} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">Temp (°C)</Label><Input type="number" step="0.1" value={form.vitalTemp || ""} onChange={(e) => setForm({ ...form, vitalTemp: parseFloat(e.target.value) || 0 })} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">RR (/min)</Label><Input type="number" value={form.vitalRr || ""} onChange={(e) => setForm({ ...form, vitalRr: parseInt(e.target.value) || 0 })} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">SpO2 (%)</Label><Input type="number" step="0.1" value={form.vitalSpO2 || ""} onChange={(e) => setForm({ ...form, vitalSpO2: parseFloat(e.target.value) || 0 })} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">Weight (kg)</Label><Input type="number" step="0.1" value={form.vitalWeight || ""} onChange={(e) => setForm({ ...form, vitalWeight: parseFloat(e.target.value) || 0 })} onBlur={calcBMI} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">Height (cm)</Label><Input type="number" step="0.1" value={form.vitalHeight || ""} onChange={(e) => setForm({ ...form, vitalHeight: parseFloat(e.target.value) || 0 })} onBlur={calcBMI} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label className="text-xs">BMI</Label><Input type="number" step="0.1" value={form.vitalBmi || ""} readOnly className="bg-muted" /></div>
            </div>

            <Separator />
            <p className="text-sm font-medium">การวินิจฉัยและรักษา</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Diagnosis</Label><Textarea value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} rows={2} disabled={!isEditable} /></div>
              <div className="space-y-1"><Label>ICD-10</Label><Input value={form.icd10Code} onChange={(e) => setForm({ ...form, icd10Code: e.target.value })} placeholder="เช่น J06.9" disabled={!isEditable} /></div>
            </div>
            <div className="space-y-1"><Label>แผนการรักษา</Label><Textarea value={form.treatmentPlan} onChange={(e) => setForm({ ...form, treatmentPlan: e.target.value })} rows={2} disabled={!isEditable} /></div>
            <div className="space-y-1"><Label>หัตถการที่ทำ</Label><Textarea value={form.proceduresDone} onChange={(e) => setForm({ ...form, proceduresDone: e.target.value })} rows={2} disabled={!isEditable} /></div>
            <div className="space-y-1"><Label>หมายเหตุ</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} disabled={!isEditable} /></div>

            <Separator />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>ค่ามือ (THB) — override</Label>
                <Input type="number" step="0.01" value={form.doctorFee || ""} onChange={(e) => setForm({ ...form, doctorFee: parseFloat(e.target.value) || 0 })} disabled={!isEditable} />
              </div>
              <div className="flex items-end">
                {visit.doctorFeeAuto && <Badge variant="secondary">Auto DF</Badge>}
              </div>
            </div>
          </TabsContent>

          {/* Before/After Photos Tab */}
          <TabsContent value="photos" className="space-y-4">
            <VisitPhotos visitId={visitId} editable={isEditable} onCountChange={setPhotoCount} />
          </TabsContent>

          {/* Services Tab (for auto DF calculation) */}
          <TabsContent value="services" className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">บริการที่ทำ — ค่ามือจะถูกคำนวณอัตโนมัติเมื่อปิด Visit</p>
              {isEditable && (
                <Button size="sm" onClick={() => {
                  setServiceForm({ serviceId: "", serviceName: "", price: 0, doctorFee: 0, doctorFeeType: "fixed", notes: "" })
                  setShowServiceDialog(true)
                }}><Plus className="h-4 w-4 mr-1" />เพิ่มบริการ</Button>
              )}
            </div>
            {visitServices.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีบริการ</div>
            ) : (
              <div className="space-y-2">
                {visitServices.map(vs => (
                  <Card key={vs.id}>
                    <CardContent className="p-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">{vs.serviceName}</p>
                        <p className="text-xs text-muted-foreground">ราคา: {formatPrice(vs.price)} | ค่ามือ: {formatPrice(vs.doctorFee)} ({vs.doctorFeeType})</p>
                      </div>
                      {isEditable && (
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteService(vs.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
                <div className="text-right text-sm font-medium">
                  รวมค่ามือ: {formatPrice(visitServices.reduce((sum, vs) => sum + vs.doctorFee, 0))}
                </div>
              </div>
            )}
          </TabsContent>

          {/* Labs Tab */}
          <TabsContent value="labs" className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">ผล Lab / X-ray / Imaging</p>
              {isEditable && (
                <Button size="sm" onClick={() => {
                  setLabForm({ testName: "", testCategory: "lab", result: "", normalRange: "", unit: "", isAbnormal: false, notes: "" })
                  setShowLabDialog(true)
                }}><Plus className="h-4 w-4 mr-1" />เพิ่มผล Lab</Button>
              )}
            </div>
            {labs.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีผล Lab</div>
            ) : (
              <div className="space-y-2">
                {labs.map(l => (
                  <Card key={l.id} className={l.isAbnormal ? "border-destructive/50" : ""}>
                    <CardContent className="p-3 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium">{l.testName}</p>
                          <Badge variant="outline" className="text-xs">{l.testCategory}</Badge>
                          {l.isAbnormal && <Badge variant="destructive" className="text-xs">ผิดปกติ</Badge>}
                        </div>
                        <p className="text-sm">ผล: <span className={l.isAbnormal ? "text-destructive font-medium" : ""}>{l.result || "-"}</span> {l.unit} {l.normalRange && <span className="text-xs text-muted-foreground">(ปกติ: {l.normalRange})</span>}</p>
                        {l.notes && <p className="text-xs text-muted-foreground">{l.notes}</p>}
                      </div>
                      {isEditable && (
                        <Button size="sm" variant="ghost" onClick={() => handleDeleteLab(l.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Face Chart Tab */}
          <TabsContent value="facechart" className="space-y-4">
            <div className="flex justify-between items-center">
              <p className="text-sm text-muted-foreground">Face Chart / Body Chart annotations</p>
              {isEditable && (
                <Button size="sm" onClick={() => {
                  setChartForm({ templateType: "face_front", annotationsJson: "[]", notes: "" })
                  setShowChartDialog(true)
                }}><Plus className="h-4 w-4 mr-1" />เพิ่ม Face Chart</Button>
              )}
            </div>
            {charts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มี Face Chart</div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {charts.map(fc => (
                  <Card key={fc.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm">{fc.templateType.replace(/_/g, " ")}</CardTitle>
                        {isEditable && (
                          <Button size="sm" variant="ghost" onClick={() => handleDeleteChart(fc.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="p-3">
                      {fc.imageUrl && <img src={fc.imageUrl} alt="Face Chart" className="w-full rounded mb-2" />}
                      <p className="text-xs text-muted-foreground">Annotations: {fc.annotationsJson.length > 50 ? fc.annotationsJson.substring(0, 50) + "..." : fc.annotationsJson}</p>
                      {fc.notes && <p className="text-xs text-muted-foreground mt-1">{fc.notes}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Lab Dialog */}
      <Dialog open={showLabDialog} onOpenChange={setShowLabDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เพิ่มผล Lab / X-ray</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2"><Label>ชื่อ Test *</Label><Input value={labForm.testName} onChange={(e) => setLabForm({ ...labForm, testName: e.target.value })} placeholder="เช่น CBC, FBS, Chest X-ray" /></div>
            <div className="space-y-2">
              <Label>ประเภท</Label>
              <Select value={labForm.testCategory} onValueChange={(v) => setLabForm({ ...labForm, testCategory: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lab">Lab</SelectItem>
                  <SelectItem value="xray">X-ray</SelectItem>
                  <SelectItem value="imaging">Imaging</SelectItem>
                  <SelectItem value="other">อื่นๆ</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">ผล</Label><Input value={labForm.result} onChange={(e) => setLabForm({ ...labForm, result: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">ค่าปกติ</Label><Input value={labForm.normalRange} onChange={(e) => setLabForm({ ...labForm, normalRange: e.target.value })} /></div>
              <div className="space-y-1"><Label className="text-xs">หน่วย</Label><Input value={labForm.unit} onChange={(e) => setLabForm({ ...labForm, unit: e.target.value })} /></div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" checked={labForm.isAbnormal} onChange={(e) => setLabForm({ ...labForm, isAbnormal: e.target.checked })} />
              <Label className="text-sm">ผลผิดปกติ</Label>
            </div>
            <div className="space-y-2"><Label>หมายเหตุ</Label><Textarea value={labForm.notes} onChange={(e) => setLabForm({ ...labForm, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowLabDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddLab} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Face Chart Dialog */}
      <Dialog open={showChartDialog} onOpenChange={setShowChartDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เพิ่ม Face Chart</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Template</Label>
              <Select value={chartForm.templateType} onValueChange={(v) => setChartForm({ ...chartForm, templateType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="face_front">Face (หน้า)</SelectItem>
                  <SelectItem value="face_side_left">Face (ซ้าย)</SelectItem>
                  <SelectItem value="face_side_right">Face (ขวา)</SelectItem>
                  <SelectItem value="body_front">Body (หน้า)</SelectItem>
                  <SelectItem value="body_back">Body (หลัง)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Annotations (JSON)</Label><Textarea value={chartForm.annotationsJson} onChange={(e) => setChartForm({ ...chartForm, annotationsJson: e.target.value })} rows={4} placeholder='[{"x":50,"y":30,"label":"Botox 4u"}]' /></div>
            <div className="space-y-2"><Label>หมายเหตุ</Label><Textarea value={chartForm.notes} onChange={(e) => setChartForm({ ...chartForm, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowChartDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddChart} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Service Dialog */}
      <Dialog open={showServiceDialog} onOpenChange={setShowServiceDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เพิ่มบริการ</DialogTitle>
            <DialogDescription>เลือกบริการที่ทำสำหรับคำนวณค่ามืออัตโนมัติ</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>บริการ</Label>
              <Select value={serviceForm.serviceId} onValueChange={(v) => {
                const svc = services.find(s => s.id === v)
                if (svc) {
                  setServiceForm({
                    ...serviceForm,
                    serviceId: v,
                    serviceName: svc.name,
                    price: svc.price || 0,
                    doctorFee: svc.doctorFee || 0,
                    doctorFeeType: svc.doctorFeeType || "fixed",
                  })
                }
              }}>
                <SelectTrigger><SelectValue placeholder="เลือกบริการ" /></SelectTrigger>
                <SelectContent>
                  {services.filter(s => s.isActive).map(s => <SelectItem key={s.id} value={s.id}>{s.name} — {formatPrice(s.price || 0)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">ราคา</Label><Input type="number" step="0.01" value={serviceForm.price || ""} onChange={(e) => setServiceForm({ ...serviceForm, price: parseFloat(e.target.value) || 0 })} /></div>
              <div className="space-y-1"><Label className="text-xs">ค่ามือ</Label><Input type="number" step="0.01" value={serviceForm.doctorFee || ""} onChange={(e) => setServiceForm({ ...serviceForm, doctorFee: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <div className="space-y-2"><Label>หมายเหตุ</Label><Textarea value={serviceForm.notes} onChange={(e) => setServiceForm({ ...serviceForm, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowServiceDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddService} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
