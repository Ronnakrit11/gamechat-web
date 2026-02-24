"use client"

import * as React from "react"
import { CalendarDays, Users, DoorOpen, CreditCard, Star, TrendingUp, DollarSign, Clock, Activity, Sparkles } from "lucide-react"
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
  spaBookingApi,
  type SpaDashboardStats, type SpaPopularService, type SpaTopTherapist, type SpaBooking,
} from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  booked: { label: "จองแล้ว", variant: "outline" },
  confirmed: { label: "ยืนยัน", variant: "default" },
  arrived: { label: "มาถึง", variant: "default" },
  in_service: { label: "กำลังให้บริการ", variant: "default" },
  completed: { label: "เสร็จสิ้น", variant: "secondary" },
  paid: { label: "ชำระแล้ว", variant: "secondary" },
  cancelled: { label: "ยกเลิก", variant: "destructive" },
  no_show: { label: "ไม่มา", variant: "destructive" },
}

export default function SpaDashboardPage() {
  const { selectedBranchId } = useSpaBranch()
  const [stats, setStats] = React.useState<SpaDashboardStats | null>(null)
  const [popularServices, setPopularServices] = React.useState<SpaPopularService[]>([])
  const [topTherapists, setTopTherapists] = React.useState<SpaTopTherapist[]>([])
  const [todayBookings, setTodayBookings] = React.useState<SpaBooking[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const today = new Date().toISOString().split("T")[0]
      const [dashRes, bookingsRes] = await Promise.all([
        spaBookingApi.dashboard(),
        spaBookingApi.list(today, undefined, selectedBranchId || undefined),
      ])
      if (dashRes.data) {
        setStats(dashRes.data.stats)
        setPopularServices(dashRes.data.popularServices || [])
        setTopTherapists(dashRes.data.topTherapists || [])
      }
      if (bookingsRes.data) setTodayBookings(bookingsRes.data)
      setIsLoading(false)
    }
    fetchData()
  }, [selectedBranchId])

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatTime = (t: string) => { try { return new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) } catch { return "-" } }

  const activeBookings = todayBookings.filter((b) => ["booked", "confirmed", "arrived", "in_service"].includes(b.status))

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>แดชบอร์ดสปา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">แดชบอร์ดสปา</h1>
          <p className="text-muted-foreground">ภาพรวมการทำงานของสปา</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">จองวันนี้</CardTitle>
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.todayBookings || 0}</div>
                  <p className="text-xs text-muted-foreground">รอ {stats?.todayWaiting || 0} / เสร็จ {stats?.todayCompleted || 0}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">รายได้วันนี้</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatPrice(stats?.todayRevenue || 0)}</div>
                  <p className="text-xs text-muted-foreground">ชำระแล้ว</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">รายได้เดือนนี้</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatPrice(stats?.monthRevenue || 0)}</div>
                  <p className="text-xs text-muted-foreground">{stats?.monthBookings || 0} จอง</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">เทอราปิสต์</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.activeTherapists || 0}</div>
                  <p className="text-xs text-muted-foreground">ที่ใช้งาน</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">ห้องนวด</CardTitle>
                  <DoorOpen className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.activeRooms || 0}</div>
                  <p className="text-xs text-muted-foreground">ที่ใช้งาน</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs font-medium">คะแนนรีวิว</CardTitle>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.avgRating ? stats.avgRating.toFixed(1) : "0"}</div>
                  <p className="text-xs text-muted-foreground">{stats?.totalReviews || 0} รีวิว</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Today's Queue */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm"><Activity className="h-4 w-4" />คิววันนี้</CardTitle>
                  <CardDescription>{activeBookings.length} รายการที่ยังไม่เสร็จ</CardDescription>
                </CardHeader>
                <CardContent>
                  {activeBookings.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีคิวที่รอ</p>
                  ) : (
                    <div className="space-y-3">
                      {activeBookings.slice(0, 6).map((b) => {
                        const st = statusConfig[b.status] || { label: b.status, variant: "outline" as const }
                        return (
                          <div key={b.id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-3">
                              {b.queueNumber > 0 && (
                                <div className="flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-bold">
                                  {b.queueNumber}
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-xs">{b.customerName || "ไม่ระบุ"}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  <Clock className="h-3 w-3 inline mr-0.5" />{formatTime(b.startTime)}
                                  {b.therapistName && <> · {b.therapistName}</>}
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
                    <Link href="/spa-bookings"><Button variant="outline" size="sm" className="w-full text-xs">ดูจองคิวทั้งหมด</Button></Link>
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
                  {popularServices.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีข้อมูล</p>
                  ) : (
                    <div className="space-y-3">
                      {popularServices.map((s, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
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
                    <Link href="/spa-services"><Button variant="outline" size="sm" className="w-full text-xs">จัดการบริการ</Button></Link>
                  </div>
                </CardContent>
              </Card>

              {/* Top Therapists */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm"><Star className="h-4 w-4" />เทอราปิสต์ยอดนิยม</CardTitle>
                  <CardDescription>เดือนนี้</CardDescription>
                </CardHeader>
                <CardContent>
                  {topTherapists.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">ไม่มีข้อมูล</p>
                  ) : (
                    <div className="space-y-3">
                      {topTherapists.map((t, idx) => (
                        <div key={idx} className="flex items-center justify-between text-sm">
                          <div>
                            <p className="font-medium text-xs">{t.therapistName}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {t.avgRating > 0 && <><Star className="h-3 w-3 inline text-yellow-500 mr-0.5" />{t.avgRating.toFixed(1)}</>}
                            </p>
                          </div>
                          <Badge variant="secondary" className="text-xs">{t.count} ครั้ง</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-3">
                    <Link href="/therapists"><Button variant="outline" size="sm" className="w-full text-xs">จัดการเทอราปิสต์</Button></Link>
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
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <Link href="/spa-bookings">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <CalendarDays className="h-6 w-6" />
                      <span className="text-sm">จองคิว</span>
                    </Button>
                  </Link>
                  <Link href="/therapists">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <Users className="h-6 w-6" />
                      <span className="text-sm">เทอราปิสต์</span>
                    </Button>
                  </Link>
                  <Link href="/spa-services">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <Sparkles className="h-6 w-6" />
                      <span className="text-sm">บริการ</span>
                    </Button>
                  </Link>
                  <Link href="/spa-billing">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <DollarSign className="h-6 w-6" />
                      <span className="text-sm">ใบเสร็จ</span>
                    </Button>
                  </Link>
                  <Link href="/spa-memberships">
                    <Button variant="outline" className="w-full h-auto py-4 flex flex-col gap-2">
                      <CreditCard className="h-6 w-6" />
                      <span className="text-sm">สมาชิก</span>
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
