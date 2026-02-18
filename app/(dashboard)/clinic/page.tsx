"use client"

import * as React from "react"
import { CalendarDays, Users, Stethoscope, Pill, Clock, AlertTriangle, Activity, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import Link from "next/link"
import {
  appointmentApi, patientApi, doctorApi, medicationApi,
  type Appointment, type Medication,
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

export default function ClinicDashboardPage() {
  const [stats, setStats] = React.useState({ total: 0, completed: 0, waiting: 0 })
  const [todayAppointments, setTodayAppointments] = React.useState<Appointment[]>([])
  const [lowStockMeds, setLowStockMeds] = React.useState<Medication[]>([])
  const [patientCount, setPatientCount] = React.useState(0)
  const [doctorCount, setDoctorCount] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const today = new Date().toISOString().split("T")[0]
      const [statsRes, apptRes, lowRes, patRes, docRes] = await Promise.all([
        appointmentApi.getTodayStats(),
        appointmentApi.list(today),
        medicationApi.listLowStock(),
        patientApi.list(),
        doctorApi.list(),
      ])
      if (statsRes.data) setStats(statsRes.data)
      if (apptRes.data) setTodayAppointments(apptRes.data)
      if (lowRes.data) setLowStockMeds(lowRes.data)
      if (patRes.data) setPatientCount(patRes.data.length)
      if (docRes.data) setDoctorCount(docRes.data.filter((d) => d.isActive).length)
      setIsLoading(false)
    }
    fetchData()
  }, [])

  const formatTime = (t: string) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })

  const activeAppointments = todayAppointments.filter((a) => ["scheduled", "confirmed", "arrived", "in_progress"].includes(a.status))

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>แดชบอร์ดคลินิก</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">แดชบอร์ดคลินิก</h1>
          <p className="text-muted-foreground">ภาพรวมการทำงานของคลินิกวันนี้</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">นัดหมายวันนี้</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  <p className="text-xs text-muted-foreground">รอ {stats.waiting} / เสร็จ {stats.completed}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">คนไข้ทั้งหมด</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{patientCount}</div>
                  <p className="text-xs text-muted-foreground">ในระบบ</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">แพทย์</CardTitle>
                  <Stethoscope className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{doctorCount}</div>
                  <p className="text-xs text-muted-foreground">ที่ใช้งานอยู่</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">ยาใกล้หมด</CardTitle>
                  <Pill className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${lowStockMeds.length > 0 ? "text-orange-500" : ""}`}>{lowStockMeds.length}</div>
                  <p className="text-xs text-muted-foreground">รายการ</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Today's Queue */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5" />คิววันนี้</CardTitle>
                  <CardDescription>{activeAppointments.length} รายการที่ยังไม่เสร็จ</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeAppointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีคิวที่รอ</p>
                  ) : (
                    <div className="space-y-3">
                      {activeAppointments.slice(0, 8).map((a) => {
                        const st = statusMap[a.status] || { label: a.status, variant: "outline" as const }
                        return (
                          <div key={a.id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-3">
                              {a.isWalkin && a.queueNumber > 0 && (
                                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-bold">
                                  {a.queueNumber}
                                </div>
                              )}
                              <div>
                                <p className="font-medium">{a.patientName || "ไม่ระบุ"}</p>
                                <p className="text-xs text-muted-foreground">
                                  <Clock className="h-3 w-3 inline mr-1" />{formatTime(a.startTime)}
                                  {a.doctorName && <> · {a.doctorName}</>}
                                </p>
                              </div>
                            </div>
                            <Badge variant={st.variant}>{st.label}</Badge>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  <div className="mt-4">
                    <Link href="/appointments">
                      <Button variant="outline" size="sm" className="w-full">ดูนัดหมายทั้งหมด</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>

              {/* Low Stock Medications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-orange-500" />ยาใกล้หมด
                  </CardTitle>
                  <CardDescription>ยาที่มีจำนวนต่ำกว่าขั้นต่ำ</CardDescription>
                </CardHeader>
                <CardContent>
                  {lowStockMeds.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มียาใกล้หมด</p>
                  ) : (
                    <div className="space-y-3">
                      {lowStockMeds.slice(0, 8).map((m) => (
                        <div key={m.id} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium">{m.name}</p>
                            <p className="text-xs text-muted-foreground">{m.genericName || ""}</p>
                          </div>
                          <Badge variant="outline" className="text-orange-600 border-orange-300">
                            เหลือ {m.stock} {m.unit}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4">
                    <Link href="/medications">
                      <Button variant="outline" size="sm" className="w-full">จัดการคลังยา</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Links */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" />เมนูด่วน</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Link href="/patients">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <Users className="h-6 w-6" />
                      <span className="text-sm">ทะเบียนคนไข้</span>
                    </Button>
                  </Link>
                  <Link href="/appointments">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <CalendarDays className="h-6 w-6" />
                      <span className="text-sm">นัดหมาย</span>
                    </Button>
                  </Link>
                  <Link href="/doctors">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <Stethoscope className="h-6 w-6" />
                      <span className="text-sm">แพทย์</span>
                    </Button>
                  </Link>
                  <Link href="/medications">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <Pill className="h-6 w-6" />
                      <span className="text-sm">คลังยา</span>
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </>
  )
}
