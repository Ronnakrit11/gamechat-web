"use client"

import * as React from "react"
import { Loader2, User, Phone, AlertTriangle, Heart, Calendar, Stethoscope, Link2, Unlink, ChevronDown, ChevronUp, Plus, HandCoins } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RecordPaymentDialog } from "@/components/record-payment-dialog"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { patientApi, appointmentApi, treatmentApi, type Patient, type Appointment, type TreatmentRecord } from "@/lib/api"
import { type Conversation } from "@/store/inbox.store"
import { toast } from "sonner"
import Link from "next/link"

interface PatientInfoPanelProps {
  conversation: Conversation
}

export function PatientInfoPanel({ conversation }: PatientInfoPanelProps) {
  const [patient, setPatient] = React.useState<Patient | null>(null)
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [appointments, setAppointments] = React.useState<Appointment[]>([])
  const [treatments, setTreatments] = React.useState<TreatmentRecord[]>([])
  const [showPay, setShowPay] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isLinking, setIsLinking] = React.useState(false)
  const [selectedPatientId, setSelectedPatientId] = React.useState("")
  const [showLinkForm, setShowLinkForm] = React.useState(false)
  const [showAppointments, setShowAppointments] = React.useState(true)
  const [showTreatments, setShowTreatments] = React.useState(false)

  const fetchPatient = async () => {
    setIsLoading(true)
    const res = await patientApi.getByConversation(conversation.id)
    if (res.data) {
      setPatient(res.data)
      // Fetch related data
      const [apptRes, treatRes] = await Promise.all([
        appointmentApi.list(undefined, res.data.id),
        treatmentApi.list(res.data.id),
      ])
      if (apptRes.data) setAppointments(apptRes.data)
      if (treatRes.data) setTreatments(treatRes.data)
    } else {
      setPatient(null)
    }
    setIsLoading(false)
  }

  const fetchPatients = async () => {
    const res = await patientApi.list()
    if (res.data) setPatients(res.data)
  }

  React.useEffect(() => {
    fetchPatient()
    fetchPatients()
  }, [conversation.id])

  const handleLink = async () => {
    if (!selectedPatientId) return
    setIsLinking(true)
    const res = await patientApi.linkConversation(selectedPatientId, conversation.id)
    if (res.error) {
      toast.error("เชื่อมต่อไม่สำเร็จ")
    } else {
      toast.success("เชื่อมต่อคนไข้กับแชทสำเร็จ")
      setShowLinkForm(false)
      fetchPatient()
    }
    setIsLinking(false)
  }

  const handleUnlink = async () => {
    if (!patient) return
    setIsLinking(true)
    const res = await patientApi.unlinkConversation(patient.id, conversation.id)
    if (res.error) {
      toast.error("ยกเลิกการเชื่อมต่อไม่สำเร็จ")
    } else {
      toast.success("ยกเลิกการเชื่อมต่อสำเร็จ")
      setPatient(null)
      setAppointments([])
      setTreatments([])
    }
    setIsLinking(false)
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })
  const formatTime = (t: string) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })

  const statusMap: Record<string, string> = {
    scheduled: "นัดหมาย", confirmed: "ยืนยัน", arrived: "มาถึง",
    in_progress: "กำลังรักษา", completed: "เสร็จสิ้น", cancelled: "ยกเลิก", no_show: "ไม่มา",
  }

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center border-l bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col border-l bg-background">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Stethoscope className="h-4 w-4" />ข้อมูลคนไข้
        </h3>
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowPay(true)}>
          <HandCoins className="h-3.5 w-3.5 mr-1" />บันทึกรับเงิน
        </Button>
      </div>
      <RecordPaymentDialog
        open={showPay}
        onOpenChange={setShowPay}
        defaults={{ customerName: conversation.customerName, patientId: patient?.id, channel: conversation.platform, notes: "จากแชต" }}
      />

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {!patient ? (
            /* No patient linked */
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground text-center py-2">ยังไม่ได้เชื่อมต่อคนไข้กับแชทนี้</p>
              {!showLinkForm ? (
                <Button variant="outline" size="sm" className="w-full" onClick={() => setShowLinkForm(true)}>
                  <Link2 className="h-4 w-4 mr-2" />เชื่อมต่อคนไข้
                </Button>
              ) : (
                <div className="space-y-2">
                  <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue placeholder="เลือกคนไข้..." />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.firstName} {p.lastName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex gap-2">
                    <Button size="sm" className="flex-1" onClick={handleLink} disabled={isLinking || !selectedPatientId}>
                      {isLinking ? "กำลังเชื่อม..." : "เชื่อมต่อ"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setShowLinkForm(false)}>ยกเลิก</Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Patient linked - show info */
            <>
              {/* Patient Header */}
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-sm">{patient.firstName} {patient.lastName}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    {patient.gender && <span>{patient.gender === "male" ? "ชาย" : "หญิง"}</span>}
                    {patient.bloodType && <Badge variant="outline" className="text-[10px] h-4">กรุ๊ป {patient.bloodType}</Badge>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleUnlink} title="ยกเลิกการเชื่อมต่อ">
                  <Unlink className="h-3 w-3" />
                </Button>
              </div>

              {/* Contact */}
              {patient.phone && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Phone className="h-3 w-3" />{patient.phone}
                </div>
              )}

              {/* Allergies Warning */}
              {patient.allergies && (
                <div className="rounded-md bg-destructive/10 border border-destructive/20 p-2">
                  <p className="text-xs font-medium text-destructive flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />แพ้ยา
                  </p>
                  <p className="text-xs text-destructive/80 mt-0.5">{patient.allergies}</p>
                </div>
              )}

              {/* Chronic Diseases */}
              {patient.chronicDiseases && (
                <div className="rounded-md bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 p-2">
                  <p className="text-xs font-medium text-orange-600 flex items-center gap-1">
                    <Heart className="h-3 w-3" />โรคประจำตัว
                  </p>
                  <p className="text-xs text-orange-600/80 mt-0.5">{patient.chronicDiseases}</p>
                </div>
              )}

              {/* View Full Profile Link */}
              <Link href={`/patients/${patient.id}`}>
                <Button variant="outline" size="sm" className="w-full text-xs">
                  <User className="h-3 w-3 mr-1" />ดูข้อมูลเต็ม
                </Button>
              </Link>

              {/* Appointments Section */}
              <div className="rounded-lg border">
                <button
                  className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
                  onClick={() => setShowAppointments(!showAppointments)}
                >
                  <span className="flex items-center gap-2 text-xs">
                    <Calendar className="h-3.5 w-3.5" />นัดหมาย ({appointments.length})
                  </span>
                  {showAppointments ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showAppointments && (
                  <div className="border-t px-3 py-2 space-y-2">
                    {appointments.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-1">ไม่มีนัดหมาย</p>
                    ) : (
                      appointments.slice(0, 5).map((a) => (
                        <div key={a.id} className="text-xs border-b last:border-0 pb-1.5 last:pb-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{formatDate(a.startTime)}</span>
                            <Badge variant="outline" className="text-[10px] h-4">{statusMap[a.status] || a.status}</Badge>
                          </div>
                          <p className="text-muted-foreground">{formatTime(a.startTime)} {a.doctorName && `· ${a.doctorName}`}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Treatment History Section */}
              <div className="rounded-lg border">
                <button
                  className="flex w-full items-center justify-between px-3 py-2 text-sm font-medium hover:bg-muted/50"
                  onClick={() => setShowTreatments(!showTreatments)}
                >
                  <span className="flex items-center gap-2 text-xs">
                    <Stethoscope className="h-3.5 w-3.5" />ประวัติการรักษา ({treatments.length})
                  </span>
                  {showTreatments ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </button>
                {showTreatments && (
                  <div className="border-t px-3 py-2 space-y-2">
                    {treatments.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-1">ไม่มีประวัติ</p>
                    ) : (
                      treatments.slice(0, 5).map((t) => (
                        <div key={t.id} className="text-xs border-b last:border-0 pb-1.5 last:pb-0">
                          <div className="flex items-center justify-between">
                            <span className="font-medium">{formatDate(t.createdAt)}</span>
                          </div>
                          <p className="text-muted-foreground">{t.diagnosis || t.chiefComplaint || "ไม่ระบุ"}</p>
                          {t.doctorName && <p className="text-muted-foreground">{t.doctorName}</p>}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
