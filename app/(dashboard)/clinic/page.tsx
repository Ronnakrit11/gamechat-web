"use client"

import * as React from "react"
import { CalendarDays, Users, Stethoscope, Pill, Clock, AlertTriangle, Activity, TrendingUp, DollarSign, BarChart3, Building2, CheckCircle2 } from "lucide-react"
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
  appointmentApi, medicationApi,
  type Appointment, type Medication, type DashboardStats, type ClinicBranchStats,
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
  const [todayStats, setTodayStats] = React.useState({ total: 0, completed: 0, waiting: 0 })
  const [dashStats, setDashStats] = React.useState<DashboardStats | null>(null)
  const [branches, setBranches] = React.useState<ClinicBranchStats[]>([])
  const [todayAppointments, setTodayAppointments] = React.useState<Appointment[]>([])
  const [lowStockMeds, setLowStockMeds] = React.useState<Medication[]>([])
  // The quick lists render as soon as they arrive; the heavy stats stream in after
  const [isLoading, setIsLoading] = React.useState(true)
  const [statsLoading, setStatsLoading] = React.useState(true)

  React.useEffect(() => {
    const today = new Date().toISOString().split("T")[0]

    Promise.all([
      appointmentApi.getTodayStats(),
      appointmentApi.list(today),
      medicationApi.listLowStock(),
    ]).then(([statsRes, apptRes, lowRes]) => {
      if (statsRes.data) setTodayStats(statsRes.data)
      if (apptRes.data) setTodayAppointments(apptRes.data)
      if (lowRes.data) setLowStockMeds(lowRes.data)
      setIsLoading(false)
    })

    appointmentApi.getDashboardStatsByClinic().then((res) => {
      if (res.data) {
        setDashStats(res.data.overall)
        setBranches(res.data.branches || [])
      }
      setStatsLoading(false)
    })
  }, [])

  const formatTime = (t: string) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })
  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const money = (v?: number) => (statsLoading ? "…" : formatPrice(v || 0))
  const count = (v?: number) => (statsLoading ? "…" : v || 0)
  const formatMonth = (m: string) => {
    const [, mo] = m.split("-")
    const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
    return months[parseInt(mo) - 1] || mo
  }

  const activeAppointments = todayAppointments.filter((a) => ["scheduled", "confirmed", "arrived", "in_progress"].includes(a.status))

  // For simple bar chart rendering
  const maxAppt = dashStats ? Math.max(...dashStats.monthly.map(m => m.totalAppointments), 1) : 1
  const maxRev = dashStats ? Math.max(...dashStats.monthly.map(m => m.totalRevenue), 1) : 1

  return (
    <div className="flex flex-col h-full overflow-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>แดชบอร์ดคลินิก</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">แดชบอร์ดคลินิก</h1>
          <p className="text-muted-foreground">ภาพรวมการทำงานของคลินิก</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">นัดหมายวันนี้</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{todayStats.total}</div>
                  <p className="text-xs text-muted-foreground">รอ {todayStats.waiting} / เสร็จ {todayStats.completed}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">คนไข้ทั้งหมด</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{count(dashStats?.totalPatients)}</div>
                  <p className="text-xs text-muted-foreground">ในระบบ</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">แพทย์</CardTitle>
                  <Stethoscope className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{count(dashStats?.activeDoctors)}</div>
                  <p className="text-xs text-muted-foreground">ที่ใช้งานอยู่</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">รายได้วันนี้</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{money(dashStats?.todayRevenue)}</div>
                  <p className="text-xs text-muted-foreground">เงินที่รับจริง (ตรงกับ ERP)</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">รายได้เดือนนี้</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{money(dashStats?.monthRevenue)}</div>
                  <p className="text-xs text-muted-foreground">
                    คอร์ส {money(dashStats?.monthCourseRevenue)} · หัตถการ {money(dashStats?.monthTreatmentRevenue)}
                    {(dashStats?.monthOtherRevenue || 0) > 0 && <> · อื่นๆ {money(dashStats?.monthOtherRevenue)}</>}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">ค่ามือหมอค้างจ่าย</CardTitle>
                  <Stethoscope className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${(dashStats?.pendingDoctorFee || 0) > 0 ? "text-orange-500" : ""}`}>{money(dashStats?.pendingDoctorFee)}</div>
                  <p className="text-xs text-muted-foreground">จ่ายแล้วเดือนนี้ {money(dashStats?.monthDoctorFeePaid)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">ยาใกล้หมด</CardTitle>
                  <Pill className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${lowStockMeds.length > 0 ? "text-orange-500" : ""}`}>{lowStockMeds.length}</div>
                  <p className="text-xs text-muted-foreground">รายการ</p>
                </CardContent>
              </Card>
            </div>

            {/* Per-Branch Stats */}
            {branches.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold">แยกตามสาขา</h2>
                  <Badge variant="secondary" className="text-xs">{branches.length} สาขา</Badge>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {branches.map((b) => {
                    const todayPct = b.todayTotal > 0 ? Math.round((b.todayCompleted / b.todayTotal) * 100) : 0
                    return (
                      <Card key={b.clinicId} className="relative overflow-hidden">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-primary/20">
                          <div className="h-full bg-primary transition-all" style={{ width: `${todayPct}%` }} />
                        </div>
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-sm">
                            <Building2 className="h-4 w-4 text-primary" />
                            {b.clinicName}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="text-center">
                              <div className="text-lg font-bold">{b.todayTotal}</div>
                              <p className="text-[10px] text-muted-foreground">นัดวันนี้</p>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-green-600">{b.todayCompleted}</div>
                              <p className="text-[10px] text-muted-foreground">เสร็จแล้ว</p>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-orange-500">{b.todayWaiting}</div>
                              <p className="text-[10px] text-muted-foreground">รอดำเนินการ</p>
                            </div>
                          </div>
                          <Separator />
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center gap-2">
                              <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">{b.monthTotal}</p>
                                <p className="text-[10px] text-muted-foreground">นัดเดือนนี้</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                              <div>
                                <p className="text-xs font-medium">{b.monthCompleted}</p>
                                <p className="text-[10px] text-muted-foreground">เสร็จเดือนนี้</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-3.5 w-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">{b.totalPatients}</p>
                                <p className="text-[10px] text-muted-foreground">คนไข้</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Stethoscope className="h-3.5 w-3.5 text-muted-foreground" />
                              <div>
                                <p className="text-xs font-medium">{b.activeDoctors}</p>
                                <p className="text-[10px] text-muted-foreground">แพทย์</p>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Monthly Charts Row */}
            {dashStats && dashStats.monthly.length > 0 && (
              <div className="grid md:grid-cols-2 gap-6">
                {/* Appointments Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm"><BarChart3 className="h-4 w-4" />นัดหมายรายเดือน</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end gap-2 h-32">
                      {dashStats.monthly.map((m) => (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[10px] text-muted-foreground">{m.totalAppointments}</span>
                          <div className="w-full flex flex-col gap-0.5">
                            <div
                              className="w-full bg-green-500 rounded-t"
                              style={{ height: `${Math.max((m.completedAppointments / maxAppt) * 100, 2)}px` }}
                              title={`เสร็จ: ${m.completedAppointments}`}
                            />
                            <div
                              className="w-full bg-primary rounded-t"
                              style={{ height: `${Math.max(((m.totalAppointments - m.completedAppointments - m.cancelledAppointments) / maxAppt) * 100, 2)}px` }}
                              title={`อื่นๆ: ${m.totalAppointments - m.completedAppointments - m.cancelledAppointments}`}
                            />
                            {m.cancelledAppointments > 0 && (
                              <div
                                className="w-full bg-destructive/50 rounded-t"
                                style={{ height: `${Math.max((m.cancelledAppointments / maxAppt) * 100, 2)}px` }}
                                title={`ยกเลิก: ${m.cancelledAppointments}`}
                              />
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground">{formatMonth(m.month)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-4 mt-3 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-green-500" />เสร็จสิ้น</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-primary" />อื่นๆ</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-destructive/50" />ยกเลิก</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Revenue Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm"><DollarSign className="h-4 w-4" />รายได้รายเดือน</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-end gap-2 h-32">
                      {dashStats.monthly.map((m) => (
                        <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                          <span className="text-[10px] text-muted-foreground">{m.totalRevenue > 0 ? `${(m.totalRevenue / 1000).toFixed(0)}k` : "0"}</span>
                          <div
                            className="w-full bg-emerald-500 rounded-t"
                            style={{ height: `${Math.max((m.totalRevenue / maxRev) * 100, 2)}px` }}
                          />
                          <span className="text-[10px] text-muted-foreground">{formatMonth(m.month)}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <div className="grid md:grid-cols-3 gap-6">
              {/* Today's Queue */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm"><Activity className="h-4 w-4" />คิววันนี้</CardTitle>
                  <CardDescription>{activeAppointments.length} รายการที่ยังไม่เสร็จ</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeAppointments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีคิวที่รอ</p>
                  ) : (
                    <div className="space-y-3">
                      {activeAppointments.slice(0, 6).map((a) => {
                        const st = statusMap[a.status] || { label: a.status, variant: "outline" as const }
                        return (
                          <div key={a.id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-3">
                              {a.isWalkin && a.queueNumber > 0 && (
                                <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold">
                                  {a.queueNumber}
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-xs">{a.patientName || "ไม่ระบุ"}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  <Clock className="h-3 w-3 inline mr-0.5" />{formatTime(a.startTime)}
                                  {a.doctorName && <> · {a.doctorName}</>}
                                </p>
                              </div>
                            </div>
                            <Badge variant={st.variant} className="text-[10px]">{st.label}</Badge>
                          </div>
                        )
                      })}
                    </div>
                  )}
                  <div className="mt-3">
                    <Link href="/appointments"><Button variant="outline" size="sm" className="w-full text-xs">ดูนัดหมายทั้งหมด</Button></Link>
                  </div>
                </CardContent>
              </Card>

              {/* Popular Services */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm"><TrendingUp className="h-4 w-4" />บริการยอดนิยม</CardTitle>
                  <CardDescription>เดือนนี้</CardDescription>
                </CardHeader>
                <CardContent>
                  {!dashStats?.popularServices?.length ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีข้อมูล</p>
                  ) : (
                    <div className="space-y-3">
                      {dashStats.popularServices.slice(0, 6).map((s, idx) => (
                        <div key={s.serviceId || idx} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium text-xs">{s.serviceName}</p>
                            <p className="text-[10px] text-muted-foreground">{formatPrice(s.revenue)}</p>
                          </div>
                          <Badge variant="secondary" className="text-xs">{s.count} ครั้ง</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3">
                    <Link href="/clinic-services"><Button variant="outline" size="sm" className="w-full text-xs">จัดการบริการ</Button></Link>
                  </div>
                </CardContent>
              </Card>

              {/* Low Stock Medications */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />ยาใกล้หมด
                  </CardTitle>
                  <CardDescription>ต่ำกว่าขั้นต่ำ</CardDescription>
                </CardHeader>
                <CardContent>
                  {lowStockMeds.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มียาใกล้หมด</p>
                  ) : (
                    <div className="space-y-3">
                      {lowStockMeds.slice(0, 6).map((m) => (
                        <div key={m.id} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium text-xs">{m.name}</p>
                            <p className="text-[10px] text-muted-foreground">{m.genericName || ""}</p>
                          </div>
                          <Badge variant="outline" className="text-orange-600 border-orange-300 text-[10px]">
                            เหลือ {m.stock} {m.unit}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3">
                    <Link href="/medications"><Button variant="outline" size="sm" className="w-full text-xs">จัดการคลังยา</Button></Link>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Links */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">เมนูด่วน</CardTitle>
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
    </div>
  )
}
