"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, User, Calendar, Stethoscope, Pill, Phone, Mail, AlertTriangle, Heart, Plus, Clock, Pencil, FileText } from "lucide-react"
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
  patientApi, appointmentApi, treatmentApi, prescriptionApi, doctorApi, medicationApi, clinicServiceApi,
  allergyAlertApi, opdVisitApi,
  type Patient, type Appointment, type TreatmentRecord, type Prescription, type Doctor, type Medication, type ClinicService, type BillingInvoice,
  type AllergyAlert, type OPDVisit,
} from "@/lib/api"

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  scheduled: { label: "นัดหมาย", variant: "outline" },
  confirmed: { label: "ยืนยัน", variant: "default" },
  arrived: { label: "มาถึง", variant: "default" },
  in_progress: { label: "กำลังรักษา", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  cancelled: { label: "ยกเลิก", variant: "destructive" },
  no_show: { label: "ไม่มา", variant: "destructive" },
}

export default function PatientDetailPage() {
  const params = useParams()
  const router = useRouter()
  const patientId = params.id as string

  const [patient, setPatient] = React.useState<Patient | null>(null)
  const [appointments, setAppointments] = React.useState<Appointment[]>([])
  const [treatments, setTreatments] = React.useState<TreatmentRecord[]>([])
  const [prescriptions, setPrescriptions] = React.useState<Prescription[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [medications, setMedications] = React.useState<Medication[]>([])
  const [services, setServices] = React.useState<ClinicService[]>([])
  const [alerts, setAlerts] = React.useState<AllergyAlert[]>([])
  const [opdVisits, setOpdVisits] = React.useState<OPDVisit[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  // Alert dialog
  const [showAlertDialog, setShowAlertDialog] = React.useState(false)
  const [alertForm, setAlertForm] = React.useState({ alertType: "drug_allergy", name: "", severity: "moderate", reaction: "", notes: "" })

  // Treatment dialog
  const [showTreatmentDialog, setShowTreatmentDialog] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [treatmentForm, setTreatmentForm] = React.useState({
    doctorId: "", chiefComplaint: "", presentIllness: "",
    vitalBp: "", vitalHr: 0, vitalTemp: 0, vitalRr: 0, vitalWeight: 0, vitalHeight: 0,
    diagnosis: "", icd10Code: "", treatmentPlan: "", proceduresDone: "", notes: "",
  })

  // Prescription dialog
  const [showPrescriptionDialog, setShowPrescriptionDialog] = React.useState(false)
  const [prescriptionTreatmentId, setPrescriptionTreatmentId] = React.useState("")
  const [prescriptionDoctorId, setPrescriptionDoctorId] = React.useState("")
  const [prescriptionNotes, setPrescriptionNotes] = React.useState("")
  const [prescriptionItems, setPrescriptionItems] = React.useState<Array<{
    medicationId: string; dosage: string; frequency: string; duration: string; quantity: number; notes: string
  }>>([])

  const fetchData = async () => {
    setIsLoading(true)
    const [patRes, apptRes, treatRes, presRes, docRes, medRes, svcRes, alertRes, opdRes] = await Promise.all([
      patientApi.get(patientId),
      appointmentApi.list(undefined, patientId),
      treatmentApi.list(patientId),
      prescriptionApi.list(patientId),
      doctorApi.list(),
      medicationApi.list(),
      clinicServiceApi.list(),
      allergyAlertApi.list(patientId),
      opdVisitApi.timeline(patientId),
    ])
    if (patRes.data) setPatient(patRes.data)
    if (apptRes.data) setAppointments(apptRes.data)
    if (treatRes.data) setTreatments(treatRes.data)
    if (presRes.data) setPrescriptions(presRes.data)
    if (docRes.data) setDoctors(docRes.data)
    if (medRes.data) setMedications(medRes.data)
    if (svcRes.data) setServices(svcRes.data)
    if (alertRes.data) setAlerts(alertRes.data)
    if (opdRes.data) setOpdVisits(opdRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [patientId])

  const formatDate = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
  const formatTime = (t: string) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  // Alert handlers
  const handleCreateAlert = async () => {
    if (!alertForm.name) { toast.error("กรุณากรอกชื่อสารที่แพ้/โรค"); return }
    setIsSaving(true)
    const res = await allergyAlertApi.create(patientId, alertForm)
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else { toast.success("บันทึกแจ้งเตือนสำเร็จ"); setShowAlertDialog(false); fetchData() }
    setIsSaving(false)
  }

  const handleDeleteAlert = async (alertId: string) => {
    const res = await allergyAlertApi.delete(patientId, alertId)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบแจ้งเตือนสำเร็จ"); fetchData() }
  }

  const handleCreateOPDVisit = async () => {
    const res = await opdVisitApi.create({ patientId, visitType: "new" })
    if (res.error) toast.error("สร้าง OPD Visit ไม่สำเร็จ: " + res.error)
    else { router.push(`/opd-visits/${res.data?.id}`) }
  }

  const severityLabel: Record<string, string> = { mild: "เล็กน้อย", moderate: "ปานกลาง", severe: "รุนแรง", critical: "อันตราย" }
  const alertTypeLabel: Record<string, string> = { drug_allergy: "แพ้ยา", food_allergy: "แพ้อาหาร", chronic_disease: "โรคประจำตัว", latex_allergy: "แพ้ลาเท็กซ์", other: "อื่นๆ" }
  const opdStatusLabel: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    in_progress: { label: "กำลังตรวจ", variant: "default" },
    completed: { label: "เสร็จสิ้น", variant: "secondary" },
    signed: { label: "ลงนามแล้ว", variant: "outline" },
  }

  // Treatment handlers
  const handleCreateTreatment = async () => {
    if (!treatmentForm.chiefComplaint && !treatmentForm.diagnosis) {
      toast.error("กรุณากรอกอาการหรือการวินิจฉัย")
      return
    }
    setIsSaving(true)
    const res = await treatmentApi.create({ ...treatmentForm, patientId })
    if (res.error) toast.error("บันทึกไม่สำเร็จ: " + res.error)
    else { toast.success("บันทึกการรักษาสำเร็จ"); setShowTreatmentDialog(false); fetchData() }
    setIsSaving(false)
  }

  // Prescription handlers
  const addPrescriptionItem = () => {
    setPrescriptionItems([...prescriptionItems, { medicationId: "", dosage: "", frequency: "", duration: "", quantity: 1, notes: "" }])
  }

  const updatePrescriptionItem = (index: number, field: string, value: string | number) => {
    const items = [...prescriptionItems]
    items[index] = { ...items[index], [field]: value }
    setPrescriptionItems(items)
  }

  const removePrescriptionItem = (index: number) => {
    setPrescriptionItems(prescriptionItems.filter((_, i) => i !== index))
  }

  const handleCreatePrescription = async () => {
    if (!prescriptionTreatmentId) { toast.error("กรุณาเลือกบันทึกการรักษา"); return }
    if (prescriptionItems.length === 0) { toast.error("กรุณาเพิ่มรายการยา"); return }
    const invalidItems = prescriptionItems.filter(i => !i.medicationId || i.quantity <= 0)
    if (invalidItems.length > 0) { toast.error("กรุณากรอกข้อมูลยาให้ครบ"); return }

    setIsSaving(true)
    const res = await prescriptionApi.create({
      treatmentRecordId: prescriptionTreatmentId,
      patientId,
      doctorId: prescriptionDoctorId,
      notes: prescriptionNotes,
      items: prescriptionItems,
    })
    if (res.error) toast.error("สร้างใบสั่งยาไม่สำเร็จ: " + res.error)
    else { toast.success("สร้างใบสั่งยาสำเร็จ"); setShowPrescriptionDialog(false); fetchData() }
    setIsSaving(false)
  }

  const handleDispense = async (id: string) => {
    const res = await prescriptionApi.dispense(id)
    if (res.error) toast.error("จ่ายยาไม่สำเร็จ: " + res.error)
    else { toast.success("จ่ายยาสำเร็จ ตัดสต็อกแล้ว"); fetchData() }
  }

  const handleGenerateInvoice = async (treatmentId: string) => {
    const res = await treatmentApi.generateInvoice(treatmentId, 7)
    if (res.error) toast.error("สร้างใบแจ้งหนี้ไม่สำเร็จ: " + res.error)
    else {
      toast.success(`สร้างใบแจ้งหนี้ ${res.data?.documentNumber} สำเร็จ (${formatPrice(res.data?.total || 0)})`)
      router.push("/documents")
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

  if (!patient) {
    return (
      <>
        <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
          <SidebarTrigger className="-ml-1" />
        </header>
        <div className="flex-1 flex items-center justify-center"><p className="text-muted-foreground">ไม่พบข้อมูลคนไข้</p></div>
      </>
    )
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="/patients">ทะเบียนคนไข้</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{patient.firstName} {patient.lastName}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Patient Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/patients")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">{patient.firstName} {patient.lastName}</h1>
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                {patient.gender && <span>{patient.gender === "male" ? "ชาย" : "หญิง"}</span>}
                {patient.bloodType && <Badge variant="outline">กรุ๊ป {patient.bloodType}</Badge>}
                {patient.phone && <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{patient.phone}</span>}
                {patient.email && <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{patient.email}</span>}
              </div>
            </div>
          </div>
        </div>

        {/* Alerts Bar */}
        {(alerts.filter(a => a.isActive).length > 0 || patient.allergies || patient.chronicDiseases) && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-bold text-destructive flex items-center gap-1"><AlertTriangle className="h-4 w-4" />⚠️ แจ้งเตือนสำคัญ</p>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => {
                  setAlertForm({ alertType: "drug_allergy", name: "", severity: "moderate", reaction: "", notes: "" })
                  setShowAlertDialog(true)
                }}><Plus className="h-3 w-3 mr-1" />เพิ่ม</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {alerts.filter(a => a.isActive).map(a => (
                  <Badge key={a.id} variant={a.severity === "critical" || a.severity === "severe" ? "destructive" : "outline"} className="text-xs cursor-pointer" onClick={() => handleDeleteAlert(a.id)}>
                    {alertTypeLabel[a.alertType] || a.alertType}: {a.name} ({severityLabel[a.severity] || a.severity}) {a.reaction && `— ${a.reaction}`}
                  </Badge>
                ))}
                {patient.allergies && alerts.length === 0 && <Badge variant="destructive" className="text-xs">แพ้ยา: {patient.allergies}</Badge>}
                {patient.chronicDiseases && alerts.length === 0 && <Badge variant="outline" className="text-xs border-orange-400 text-orange-600">โรคประจำตัว: {patient.chronicDiseases}</Badge>}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="treatments" className="space-y-4">
          <TabsList>
            <TabsTrigger value="opd"><FileText className="h-4 w-4 mr-1" />OPD ({opdVisits.length})</TabsTrigger>
            <TabsTrigger value="treatments"><Stethoscope className="h-4 w-4 mr-1" />การรักษา ({treatments.length})</TabsTrigger>
            <TabsTrigger value="appointments"><Calendar className="h-4 w-4 mr-1" />นัดหมาย ({appointments.length})</TabsTrigger>
            <TabsTrigger value="prescriptions"><Pill className="h-4 w-4 mr-1" />ใบสั่งยา ({prescriptions.length})</TabsTrigger>
            <TabsTrigger value="info"><User className="h-4 w-4 mr-1" />ข้อมูลส่วนตัว</TabsTrigger>
          </TabsList>

          {/* OPD Visits Tab (Timeline) */}
          <TabsContent value="opd" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={handleCreateOPDVisit}><Plus className="h-4 w-4 mr-2" />เปิด OPD Visit ใหม่</Button>
            </div>
            {opdVisits.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีประวัติ OPD</div>
            ) : (
              <div className="relative">
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-border" />
                {opdVisits.map((v) => {
                  const st = opdStatusLabel[v.status] || { label: v.status, variant: "outline" as const }
                  return (
                    <div key={v.id} className="relative pl-10 pb-6">
                      <div className="absolute left-2.5 top-1 w-3 h-3 rounded-full bg-primary border-2 border-background" />
                      <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => router.push(`/opd-visits/${v.id}`)}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs text-muted-foreground">{v.visitNumber}</span>
                              <span className="text-sm font-medium">{v.visitDate}</span>
                              <Badge variant={st.variant}>{st.label}</Badge>
                              <Badge variant="outline">{v.visitType === "follow_up" ? "Follow-up" : "ใหม่"}</Badge>
                            </div>
                            {v.doctorName && <span className="text-xs text-muted-foreground">{v.doctorName}</span>}
                          </div>
                          {v.chiefComplaint && <p className="text-sm mt-1"><span className="text-muted-foreground">CC:</span> {v.chiefComplaint}</p>}
                          {v.diagnosis && <p className="text-sm"><span className="text-muted-foreground">Dx:</span> {v.diagnosis} {v.icd10Code && <Badge variant="secondary" className="text-xs ml-1">{v.icd10Code}</Badge>}</p>}
                          {v.doctorFee > 0 && <p className="text-xs text-muted-foreground mt-1">ค่ามือ: {formatPrice(v.doctorFee)} {v.doctorFeeAuto && "(Auto)"}</p>}
                        </CardContent>
                      </Card>
                    </div>
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* Treatments Tab */}
          <TabsContent value="treatments" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => {
                setTreatmentForm({ doctorId: "", chiefComplaint: "", presentIllness: "", vitalBp: "", vitalHr: 0, vitalTemp: 0, vitalRr: 0, vitalWeight: 0, vitalHeight: 0, diagnosis: "", icd10Code: "", treatmentPlan: "", proceduresDone: "", notes: "" })
                setShowTreatmentDialog(true)
              }}>
                <Plus className="h-4 w-4 mr-2" />บันทึกการรักษา
              </Button>
            </div>
            {treatments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีประวัติการรักษา</div>
            ) : (
              treatments.map((t) => (
                <Card key={t.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{formatDate(t.createdAt)}</CardTitle>
                      {t.doctorName && <Badge variant="outline">{t.doctorName}</Badge>}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {t.chiefComplaint && <div><span className="text-xs text-muted-foreground">อาการ:</span> <span className="text-sm">{t.chiefComplaint}</span></div>}
                    {t.diagnosis && <div><span className="text-xs text-muted-foreground">วินิจฉัย:</span> <span className="text-sm font-medium">{t.diagnosis}</span> {t.icd10Code && <Badge variant="secondary" className="text-xs ml-1">{t.icd10Code}</Badge>}</div>}
                    {t.treatmentPlan && <div><span className="text-xs text-muted-foreground">แผนการรักษา:</span> <span className="text-sm">{t.treatmentPlan}</span></div>}
                    {(t.vitalBp || t.vitalHr > 0 || t.vitalTemp > 0) && (
                      <div className="flex gap-3 text-xs text-muted-foreground">
                        {t.vitalBp && <span>BP: {t.vitalBp}</span>}
                        {t.vitalHr > 0 && <span>HR: {t.vitalHr}</span>}
                        {t.vitalTemp > 0 && <span>Temp: {t.vitalTemp}°C</span>}
                        {t.vitalRr > 0 && <span>RR: {t.vitalRr}</span>}
                        {t.vitalWeight > 0 && <span>W: {t.vitalWeight} kg</span>}
                        {t.vitalHeight > 0 && <span>H: {t.vitalHeight} cm</span>}
                      </div>
                    )}
                    <div className="flex gap-2 pt-1">
                      <Button size="sm" variant="outline" onClick={() => {
                        setPrescriptionTreatmentId(t.id)
                        setPrescriptionDoctorId(t.doctorId || "")
                        setPrescriptionNotes("")
                        setPrescriptionItems([{ medicationId: "", dosage: "", frequency: "", duration: "", quantity: 1, notes: "" }])
                        setShowPrescriptionDialog(true)
                      }}>
                        <Pill className="h-3 w-3 mr-1" />สั่งยา
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleGenerateInvoice(t.id)}>
                        <FileText className="h-3 w-3 mr-1" />ออกใบแจ้งหนี้
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Appointments Tab */}
          <TabsContent value="appointments" className="space-y-3">
            {appointments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีนัดหมาย</div>
            ) : (
              appointments.map((a) => {
                const st = statusMap[a.status] || { label: a.status, variant: "outline" as const }
                return (
                  <Card key={a.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm">{formatDate(a.startTime)} {formatTime(a.startTime)} - {formatTime(a.endTime)}</span>
                            <Badge variant={st.variant}>{st.label}</Badge>
                            {a.isWalkin && <Badge variant="outline">Walk-in</Badge>}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            {a.doctorName && <span>{a.doctorName}</span>}
                            {a.serviceName && <span>{a.serviceName}</span>}
                            {a.room && <span>ห้อง: {a.room}</span>}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })
            )}
          </TabsContent>

          {/* Prescriptions Tab */}
          <TabsContent value="prescriptions" className="space-y-3">
            {prescriptions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">ไม่มีใบสั่งยา</div>
            ) : (
              prescriptions.map((p) => (
                <Card key={p.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{formatDate(p.createdAt)}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={p.status === "dispensed" ? "secondary" : p.status === "pending" ? "outline" : "default"}>
                          {p.status === "pending" ? "รอจ่ายยา" : p.status === "dispensed" ? "จ่ายแล้ว" : p.status}
                        </Badge>
                        {p.status === "pending" && (
                          <Button size="sm" onClick={() => handleDispense(p.id)}>จ่ายยา</Button>
                        )}
                      </div>
                    </div>
                    {p.doctorName && <p className="text-xs text-muted-foreground">แพทย์: {p.doctorName}</p>}
                  </CardHeader>
                  <CardContent>
                    {p.items && p.items.length > 0 && (
                      <div className="space-y-1">
                        {p.items.map((item, idx) => (
                          <div key={item.id || idx} className="flex items-center justify-between text-sm border-b last:border-0 py-1">
                            <div>
                              <span className="font-medium">{item.medicationName || "ยา"}</span>
                              <span className="text-muted-foreground ml-2">{item.dosage} {item.frequency} {item.duration}</span>
                            </div>
                            <span className="text-muted-foreground">x{item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {p.notes && <p className="text-xs text-muted-foreground mt-2">หมายเหตุ: {p.notes}</p>}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* Info Tab */}
          <TabsContent value="info">
            <Card>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div><span className="text-sm text-muted-foreground">ชื่อ:</span><p className="font-medium">{patient.firstName} {patient.lastName}</p></div>
                  <div><span className="text-sm text-muted-foreground">เลขบัตรประชาชน:</span><p>{patient.idCard || "-"}</p></div>
                  <div><span className="text-sm text-muted-foreground">วันเกิด:</span><p>{patient.dateOfBirth ? formatDate(patient.dateOfBirth) : "-"}</p></div>
                  <div><span className="text-sm text-muted-foreground">เพศ:</span><p>{patient.gender === "male" ? "ชาย" : patient.gender === "female" ? "หญิง" : "-"}</p></div>
                  <div><span className="text-sm text-muted-foreground">กรุ๊ปเลือด:</span><p>{patient.bloodType || "-"}</p></div>
                  <div><span className="text-sm text-muted-foreground">เบอร์โทร:</span><p>{patient.phone || "-"}</p></div>
                  <div><span className="text-sm text-muted-foreground">อีเมล:</span><p>{patient.email || "-"}</p></div>
                </div>
                <Separator />
                <div><span className="text-sm text-muted-foreground">ที่อยู่:</span><p>{patient.address || "-"}</p></div>
                <div><span className="text-sm text-muted-foreground">หมายเหตุ:</span><p>{patient.notes || "-"}</p></div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Treatment Dialog */}
      <Dialog open={showTreatmentDialog} onOpenChange={setShowTreatmentDialog}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>บันทึกการรักษา</DialogTitle>
            <DialogDescription>บันทึกข้อมูลการรักษาสำหรับ {patient.firstName} {patient.lastName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>แพทย์ผู้รักษา</Label>
              <Select value={treatmentForm.doctorId} onValueChange={(v) => setTreatmentForm({ ...treatmentForm, doctorId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                <SelectContent>
                  {doctors.filter(d => d.isActive).map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <p className="text-sm font-medium">อาการ</p>
            <div className="space-y-2">
              <Label>อาการสำคัญ (Chief Complaint)</Label>
              <Textarea value={treatmentForm.chiefComplaint} onChange={(e) => setTreatmentForm({ ...treatmentForm, chiefComplaint: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>ประวัติปัจจุบัน (Present Illness)</Label>
              <Textarea value={treatmentForm.presentIllness} onChange={(e) => setTreatmentForm({ ...treatmentForm, presentIllness: e.target.value })} rows={2} />
            </div>
            <Separator />
            <p className="text-sm font-medium">Vital Signs</p>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1"><Label className="text-xs">BP (mmHg)</Label><Input value={treatmentForm.vitalBp} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalBp: e.target.value })} placeholder="120/80" /></div>
              <div className="space-y-1"><Label className="text-xs">HR (bpm)</Label><Input type="number" value={treatmentForm.vitalHr || ""} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalHr: parseInt(e.target.value) || 0 })} /></div>
              <div className="space-y-1"><Label className="text-xs">Temp (°C)</Label><Input type="number" step="0.1" value={treatmentForm.vitalTemp || ""} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalTemp: parseFloat(e.target.value) || 0 })} /></div>
              <div className="space-y-1"><Label className="text-xs">RR (/min)</Label><Input type="number" value={treatmentForm.vitalRr || ""} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalRr: parseInt(e.target.value) || 0 })} /></div>
              <div className="space-y-1"><Label className="text-xs">Weight (kg)</Label><Input type="number" step="0.1" value={treatmentForm.vitalWeight || ""} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalWeight: parseFloat(e.target.value) || 0 })} /></div>
              <div className="space-y-1"><Label className="text-xs">Height (cm)</Label><Input type="number" step="0.1" value={treatmentForm.vitalHeight || ""} onChange={(e) => setTreatmentForm({ ...treatmentForm, vitalHeight: parseFloat(e.target.value) || 0 })} /></div>
            </div>
            <Separator />
            <p className="text-sm font-medium">การวินิจฉัยและรักษา</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Diagnosis</Label><Textarea value={treatmentForm.diagnosis} onChange={(e) => setTreatmentForm({ ...treatmentForm, diagnosis: e.target.value })} rows={2} /></div>
              <div className="space-y-2"><Label>ICD-10</Label><Input value={treatmentForm.icd10Code} onChange={(e) => setTreatmentForm({ ...treatmentForm, icd10Code: e.target.value })} placeholder="เช่น J06.9" /></div>
            </div>
            <div className="space-y-2"><Label>แผนการรักษา</Label><Textarea value={treatmentForm.treatmentPlan} onChange={(e) => setTreatmentForm({ ...treatmentForm, treatmentPlan: e.target.value })} rows={2} /></div>
            <div className="space-y-2"><Label>หัตถการที่ทำ</Label><Textarea value={treatmentForm.proceduresDone} onChange={(e) => setTreatmentForm({ ...treatmentForm, proceduresDone: e.target.value })} rows={2} /></div>
            <div className="space-y-2"><Label>หมายเหตุ</Label><Textarea value={treatmentForm.notes} onChange={(e) => setTreatmentForm({ ...treatmentForm, notes: e.target.value })} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTreatmentDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreateTreatment} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alert Dialog */}
      <Dialog open={showAlertDialog} onOpenChange={setShowAlertDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เพิ่มแจ้งเตือน</DialogTitle>
            <DialogDescription>บันทึกข้อมูลแพ้ยา / โรคประจำตัว</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ประเภท</Label>
              <Select value={alertForm.alertType} onValueChange={(v) => setAlertForm({ ...alertForm, alertType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="drug_allergy">แพ้ยา</SelectItem>
                  <SelectItem value="food_allergy">แพ้อาหาร</SelectItem>
                  <SelectItem value="chronic_disease">โรคประจำตัว</SelectItem>
                  <SelectItem value="latex_allergy">แพ้ลาเท็กซ์</SelectItem>
                  <SelectItem value="other">อื่นๆ</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>ชื่อสารที่แพ้ / โรค *</Label>
              <Input value={alertForm.name} onChange={(e) => setAlertForm({ ...alertForm, name: e.target.value })} placeholder="เช่น Penicillin, เบาหวาน" />
            </div>
            <div className="space-y-2">
              <Label>ความรุนแรง</Label>
              <Select value={alertForm.severity} onValueChange={(v) => setAlertForm({ ...alertForm, severity: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mild">เล็กน้อย</SelectItem>
                  <SelectItem value="moderate">ปานกลาง</SelectItem>
                  <SelectItem value="severe">รุนแรง</SelectItem>
                  <SelectItem value="critical">อันตราย</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>อาการเมื่อแพ้</Label>
              <Input value={alertForm.reaction} onChange={(e) => setAlertForm({ ...alertForm, reaction: e.target.value })} placeholder="เช่น ผื่น, หายใจลำบาก" />
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={alertForm.notes} onChange={(e) => setAlertForm({ ...alertForm, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAlertDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreateAlert} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "บันทึก"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prescription Dialog */}
      <Dialog open={showPrescriptionDialog} onOpenChange={setShowPrescriptionDialog}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>สั่งยา</DialogTitle>
            <DialogDescription>สร้างใบสั่งยาสำหรับ {patient.firstName} {patient.lastName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>แพทย์</Label>
              <Select value={prescriptionDoctorId} onValueChange={setPrescriptionDoctorId}>
                <SelectTrigger><SelectValue placeholder="เลือกแพทย์" /></SelectTrigger>
                <SelectContent>
                  {doctors.filter(d => d.isActive).map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">รายการยา</p>
              <Button size="sm" variant="outline" onClick={addPrescriptionItem}><Plus className="h-3 w-3 mr-1" />เพิ่มยา</Button>
            </div>
            {prescriptionItems.map((item, idx) => (
              <Card key={idx}>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">ยา #{idx + 1}</Label>
                    <Button size="sm" variant="ghost" className="h-6 text-xs text-destructive" onClick={() => removePrescriptionItem(idx)}>ลบ</Button>
                  </div>
                  <Select value={item.medicationId} onValueChange={(v) => updatePrescriptionItem(idx, "medicationId", v)}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="เลือกยา" /></SelectTrigger>
                    <SelectContent>
                      {medications.filter(m => m.isActive).map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.name} ({m.genericName}) - เหลือ {m.stock} {m.unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="grid grid-cols-4 gap-2">
                    <Input className="h-8 text-sm" placeholder="ขนาด เช่น 500mg" value={item.dosage} onChange={(e) => updatePrescriptionItem(idx, "dosage", e.target.value)} />
                    <Input className="h-8 text-sm" placeholder="วิธีใช้ เช่น วันละ 3 ครั้ง" value={item.frequency} onChange={(e) => updatePrescriptionItem(idx, "frequency", e.target.value)} />
                    <Input className="h-8 text-sm" placeholder="ระยะเวลา เช่น 5 วัน" value={item.duration} onChange={(e) => updatePrescriptionItem(idx, "duration", e.target.value)} />
                    <Input className="h-8 text-sm" type="number" min="1" placeholder="จำนวน" value={item.quantity} onChange={(e) => updatePrescriptionItem(idx, "quantity", parseInt(e.target.value) || 0)} />
                  </div>
                </CardContent>
              </Card>
            ))}
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={prescriptionNotes} onChange={(e) => setPrescriptionNotes(e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPrescriptionDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleCreatePrescription} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "สร้างใบสั่งยา"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
