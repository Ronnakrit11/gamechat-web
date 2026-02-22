"use client"

import * as React from "react"
import { Search, Download, Users, Banknote, CalendarDays } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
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
import {
  doctorFeeApi, courseUsageLogApi, doctorApi,
  type DoctorFeeSummary, type CourseUsageLog,
} from "@/lib/api"

interface DoctorOption { id: string; name: string }

export default function DoctorFeesPage() {
  const [summaries, setSummaries] = React.useState<DoctorFeeSummary[]>([])
  const [logs, setLogs] = React.useState<CourseUsageLog[]>([])
  const [doctors, setDoctors] = React.useState<DoctorOption[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [filterDoctor, setFilterDoctor] = React.useState("all")
  const [dateFrom, setDateFrom] = React.useState(() => {
    const d = new Date(); d.setDate(1)
    return d.toISOString().split("T")[0]
  })
  const [dateTo, setDateTo] = React.useState(() => new Date().toISOString().split("T")[0])
  const [activeTab, setActiveTab] = React.useState<"summary" | "detail">("summary")

  const fetchData = async () => {
    setIsLoading(true)
    const params = {
      doctorId: filterDoctor !== "all" ? filterDoctor : undefined,
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
    }
    const [sumRes, logRes, docRes] = await Promise.all([
      doctorFeeApi.summary(params),
      courseUsageLogApi.list({ doctorId: filterDoctor !== "all" ? filterDoctor : undefined }),
      doctorApi.list(),
    ])
    if (sumRes.data) setSummaries(sumRes.data)
    if (logRes.data) setLogs(logRes.data)
    if (docRes.data) setDoctors(docRes.data as unknown as DoctorOption[])
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterDoctor, dateFrom, dateTo])

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)
  const formatDateTime = (d: string) => {
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d }
  }

  const totalFee = summaries.reduce((s, x) => s + x.totalFee, 0)
  const totalSessions = summaries.reduce((s, x) => s + x.totalSession, 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>สรุปค่ามือหมอ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">สรุปค่ามือหมอ</h1>
            <p className="text-muted-foreground">ค่ามือจากการใช้คอร์ส/Bundle</p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap items-end">
          <div>
            <Label className="text-xs">หมอ</Label>
            <Select value={filterDoctor} onValueChange={setFilterDoctor}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="ทุกคน" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกคน</SelectItem>
                {doctors.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">ตั้งแต่</Label>
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[160px]" />
          </div>
          <div>
            <Label className="text-xs">ถึง</Label>
            <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[160px]" />
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">ค่ามือรวม</p>
              <p className="text-2xl font-bold text-orange-600">{formatPrice(totalFee)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">จำนวน Session</p>
              <p className="text-2xl font-bold">{formatNum(totalSessions)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">หมอ</p>
              <p className="text-2xl font-bold">{summaries.length} คน</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b pb-2">
          <Button variant={activeTab === "summary" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("summary")}>
            <Users className="h-4 w-4 mr-1" /> สรุปรายหมอ ({summaries.length})
          </Button>
          <Button variant={activeTab === "detail" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("detail")}>
            <CalendarDays className="h-4 w-4 mr-1" /> รายละเอียด ({logs.length})
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : activeTab === "summary" ? (
          summaries.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">ยังไม่มีข้อมูลค่ามือ</div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3">หมอ</th>
                    <th className="text-right p-3">จำนวน Session</th>
                    <th className="text-right p-3">ค่ามือรวม</th>
                    <th className="text-right p-3">เฉลี่ย/ครั้ง</th>
                  </tr>
                </thead>
                <tbody>
                  {summaries.map((s) => (
                    <tr key={s.doctorId} className="border-t hover:bg-muted/30">
                      <td className="p-3 font-medium">{s.doctorName}</td>
                      <td className="p-3 text-right">{formatNum(s.totalSession)} ครั้ง</td>
                      <td className="p-3 text-right font-bold text-orange-600">{formatPrice(s.totalFee)}</td>
                      <td className="p-3 text-right text-muted-foreground">
                        {s.totalSession > 0 ? formatPrice(s.totalFee / s.totalSession) : "-"}
                      </td>
                    </tr>
                  ))}
                  <tr className="border-t bg-muted/30 font-bold">
                    <td className="p-3">รวม</td>
                    <td className="p-3 text-right">{formatNum(totalSessions)} ครั้ง</td>
                    <td className="p-3 text-right text-orange-600">{formatPrice(totalFee)}</td>
                    <td className="p-3 text-right text-muted-foreground">
                      {totalSessions > 0 ? formatPrice(totalFee / totalSessions) : "-"}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )
        ) : (
          logs.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการ</div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3">วันที่</th>
                    <th className="text-left p-3">ลูกค้า</th>
                    <th className="text-left p-3">บริการ</th>
                    <th className="text-left p-3">หมอ</th>
                    <th className="text-right p-3">ค่ามือ</th>
                    <th className="text-left p-3">หมายเหตุ</th>
                    <th className="text-left p-3">ผู้บันทึก</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id} className="border-t hover:bg-muted/30">
                      <td className="p-3 text-xs whitespace-nowrap">{formatDateTime(log.usedAt)}</td>
                      <td className="p-3">{log.patientName || "-"}</td>
                      <td className="p-3">{log.serviceName}</td>
                      <td className="p-3 font-medium">{log.doctorName || "-"}</td>
                      <td className="p-3 text-right font-bold text-orange-600">{formatPrice(log.doctorFee)}</td>
                      <td className="p-3 text-xs text-muted-foreground">{log.notes || "-"}</td>
                      <td className="p-3 text-xs text-muted-foreground">{log.createdBy || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>
    </>
  )
}
