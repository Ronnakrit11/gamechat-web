"use client"

import * as React from "react"
import { AlertTriangle, Clock, MessageSquare, Users, RefreshCw, CheckCircle2, Calendar, Download } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { format } from "date-fns"
import { th } from "date-fns/locale"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"

interface AdminPerformance {
  adminId: string
  adminName: string
  adminEmail: string
  workShiftId: string | null
  workShiftName: string
  workShiftStart: string
  workShiftEnd: string
  totalConversations: number
  totalMessages: number
  avgResponseTime: number
  slowResponses: number
  warningCount: number
  isOnShift: boolean
}

interface SlowResponse {
  adminId: string
  adminName: string
  conversationId: string
  customerName: string
  channelType: string
  customerMessageTime: string
  adminResponseTime: string | null
  responseTimeSec: number
  isWithinShift: boolean
}

interface SlowResponseHistory {
  id: string
  adminId: string
  adminName: string
  tenantId: string
  conversationId: string | null
  customerName: string
  channelType: string
  customerMessageTime: string
  adminResponseTime: string | null
  responseTimeSeconds: number
  wasWarned: boolean
  createdAt: string
}

const performanceApi = {
  getAdminPerformance: async (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams()
    if (startDate) params.append("startDate", startDate)
    if (endDate) params.append("endDate", endDate)
    const res = await fetch(`${API_URL}/api/performance/admins?${params}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch performance data")
    return res.json()
  },
  getPendingResponses: async () => {
    const res = await fetch(`${API_URL}/api/performance/pending-responses`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch pending responses")
    return res.json()
  },
  createWarning: async (adminId: string, conversationId?: string) => {
    const res = await fetch(`${API_URL}/api/performance/warnings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ adminId, conversationId, warningType: "slow_response" }),
    })
    if (!res.ok) throw new Error("Failed to create warning")
    return res.json()
  },
  getHistory: async (startDate?: string, endDate?: string) => {
    const params = new URLSearchParams()
    if (startDate) params.append("startDate", startDate)
    if (endDate) params.append("endDate", endDate)
    const res = await fetch(`${API_URL}/api/performance/history?${params}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch history")
    return res.json()
  },
  logSlowResponse: async (data: {
    adminId: string
    conversationId?: string
    customerName?: string
    channelType?: string
    customerMessageTime?: string
    responseTimeSeconds: number
    wasWarned: boolean
  }) => {
    const res = await fetch(`${API_URL}/api/performance/history`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(data),
    })
    if (!res.ok) throw new Error("Failed to log slow response")
    return res.json()
  },
}

function formatTime(seconds: number): string {
  if (seconds === 0) return "-"
  if (seconds < 60) return `${Math.round(seconds)}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  return `${Math.round(seconds / 3600)}h ${Math.round((seconds % 3600) / 60)}m`
}

function formatShiftTime(time: string): string {
  if (!time) return "-"
  return time.slice(0, 5)
}

export default function PerformancePage() {
  const [adminPerformance, setAdminPerformance] = React.useState<AdminPerformance[]>([])
  const [pendingResponses, setPendingResponses] = React.useState<SlowResponse[]>([])
  const [slowResponseHistory, setSlowResponseHistory] = React.useState<SlowResponseHistory[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [lastRefresh, setLastRefresh] = React.useState<Date>(new Date())
  
  // Date filter for history
  const [historyStartDate, setHistoryStartDate] = React.useState<Date>(() => {
    const date = new Date()
    date.setDate(date.getDate() - 30)
    return date
  })
  const [historyEndDate, setHistoryEndDate] = React.useState<Date>(new Date())

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const [perfData, pendingData, historyData] = await Promise.all([
        performanceApi.getAdminPerformance(),
        performanceApi.getPendingResponses(),
        performanceApi.getHistory(
          format(historyStartDate, "yyyy-MM-dd"),
          format(historyEndDate, "yyyy-MM-dd")
        ),
      ])
      setAdminPerformance(perfData || [])
      setPendingResponses(pendingData || [])
      setSlowResponseHistory(historyData || [])
      setLastRefresh(new Date())
    } catch (error) {
      toast.error("Failed to load performance data")
    }
    setIsLoading(false)
  }

  const fetchHistoryOnly = async () => {
    try {
      const historyData = await performanceApi.getHistory(
        format(historyStartDate, "yyyy-MM-dd"),
        format(historyEndDate, "yyyy-MM-dd")
      )
      setSlowResponseHistory(historyData || [])
    } catch (error) {
      toast.error("Failed to load history data")
    }
  }

  // Export to Excel function
  const exportToExcel = () => {
    if (slowResponseHistory.length === 0) {
      toast.error("ไม่มีข้อมูลให้ export")
      return
    }

    // Create CSV content
    const headers = ["วันที่", "เวลา", "Admin", "ลูกค้า", "ช่องทาง", "เวลาตอบ (วินาที)", "สถานะ"]
    const rows = slowResponseHistory.map(item => [
      new Date(item.createdAt).toLocaleDateString("th-TH"),
      new Date(item.createdAt).toLocaleTimeString("th-TH"),
      item.adminName,
      item.customerName || "-",
      item.channelType || "-",
      item.responseTimeSeconds,
      item.wasWarned ? "เตือนแล้ว" : "บันทึก"
    ])

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(","))
    ].join("\n")

    // Add BOM for Thai characters
    const BOM = "\uFEFF"
    const blob = new Blob([BOM + csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `slow-response-history-${format(historyStartDate, "yyyy-MM-dd")}-to-${format(historyEndDate, "yyyy-MM-dd")}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("Export สำเร็จ")
  }

  React.useEffect(() => {
    fetchData()
    // Auto refresh every 30 seconds
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [])

  // Refetch history when date changes
  React.useEffect(() => {
    fetchHistoryOnly()
  }, [historyStartDate, historyEndDate])

  const totalConversations = adminPerformance.reduce((sum, a) => sum + a.totalConversations, 0)
  const totalSlowResponses = adminPerformance.reduce((sum, a) => sum + a.slowResponses, 0)
  const avgResponseTime = adminPerformance.length > 0
    ? adminPerformance.reduce((sum, a) => sum + a.avgResponseTime, 0) / adminPerformance.length
    : 0
  const adminsOnShift = adminPerformance.filter(a => a.isOnShift).length

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Performance</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6 overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Performance Dashboard</h1>
            <p className="text-muted-foreground">Monitor admin response times and performance</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">
              Last updated: {lastRefresh.toLocaleTimeString("th-TH")}
            </span>
            <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Conversations</CardTitle>
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalConversations}</div>
              <p className="text-xs text-muted-foreground">Last 7 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins On Shift</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminsOnShift} / {adminPerformance.length}</div>
              <p className="text-xs text-muted-foreground">Currently working</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatTime(avgResponseTime)}</div>
              <p className="text-xs text-muted-foreground">Average across all admins</p>
            </CardContent>
          </Card>

          <Card className={totalSlowResponses > 0 ? "border-orange-500" : ""}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Slow Responses</CardTitle>
              <AlertTriangle className={`h-4 w-4 ${totalSlowResponses > 0 ? "text-orange-500" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${totalSlowResponses > 0 ? "text-orange-500" : ""}`}>
                {totalSlowResponses}
              </div>
              <p className="text-xs text-muted-foreground">&gt;15 min within shift</p>
            </CardContent>
          </Card>
        </div>

        {/* Pending Responses Alert */}
        {pendingResponses.length > 0 && (
          <Card className="border-red-500 bg-red-50 dark:bg-red-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <AlertTriangle className="h-5 w-5" />
                Pending Responses ({pendingResponses.length})
              </CardTitle>
              <CardDescription>
                These conversations have been waiting for a response for more than 15 minutes (within admin shift)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Admin</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Waiting Time</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingResponses.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{item.adminName}</TableCell>
                      <TableCell>{item.customerName || "Unknown"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.channelType}</Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-red-600 font-medium">
                          {formatTime(item.responseTimeSec)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={async () => {
                            try {
                              // Create warning
                              await performanceApi.createWarning(item.adminId, item.conversationId)
                              // Log to history
                              await performanceApi.logSlowResponse({
                                adminId: item.adminId,
                                conversationId: item.conversationId,
                                customerName: item.customerName,
                                channelType: item.channelType,
                                customerMessageTime: item.customerMessageTime,
                                responseTimeSeconds: Math.round(item.responseTimeSec),
                                wasWarned: true,
                              })
                              toast.success(`Warning sent to ${item.adminName}`)
                              // Remove this item from pending responses immediately
                              setPendingResponses(prev => prev.filter(p => p.conversationId !== item.conversationId))
                              // Refresh to update warning counts and history
                              fetchData()
                            } catch {
                              toast.error("Failed to send warning")
                            }
                          }}
                        >
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Warn
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Admin Performance Table */}
        <Card>
          <CardHeader>
            <CardTitle>Admin Performance</CardTitle>
            <CardDescription>Response metrics for each admin (last 7 days)</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admin</TableHead>
                  <TableHead>Work Shift</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Conversations</TableHead>
                  <TableHead className="text-right">Avg Response</TableHead>
                  <TableHead className="text-right">Slow (&gt;15m)</TableHead>
                  <TableHead className="text-right">Warnings</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : adminPerformance.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No admin data available
                    </TableCell>
                  </TableRow>
                ) : (
                  adminPerformance.map((admin) => (
                    <TableRow key={admin.adminId}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{admin.adminName}</div>
                          <div className="text-xs text-muted-foreground">{admin.adminEmail}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {admin.workShiftName ? (
                          <div className="text-sm">
                            <div>{admin.workShiftName}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatShiftTime(admin.workShiftStart)} - {formatShiftTime(admin.workShiftEnd)}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {admin.isOnShift ? (
                          <Badge variant="default" className="bg-green-500">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            On Shift
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Off Shift</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{admin.totalConversations}</TableCell>
                      <TableCell className="text-right">
                        {formatTime(admin.avgResponseTime)}
                      </TableCell>
                      <TableCell className="text-right">
                        {admin.slowResponses > 0 ? (
                          <span className="flex items-center justify-end gap-1 text-orange-500 font-medium">
                            <AlertTriangle className="h-4 w-4" />
                            {admin.slowResponses}
                          </span>
                        ) : (
                          <span className="text-green-600">0</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {admin.warningCount > 0 ? (
                          <span className="text-red-600 font-medium">{admin.warningCount}</span>
                        ) : (
                          <span className="text-muted-foreground">0</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Slow Response History */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>ประวัติการตอบช้า</CardTitle>
                <CardDescription>บันทึกการตอบช้าทั้งหมด</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                {/* Start Date Picker */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-[130px] justify-start text-left font-normal">
                      <Calendar className="mr-2 h-4 w-4" />
                      {format(historyStartDate, "dd MMM yy", { locale: th })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={historyStartDate}
                      onSelect={(date) => date && setHistoryStartDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                <span className="text-muted-foreground">ถึง</span>
                {/* End Date Picker */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="w-[130px] justify-start text-left font-normal">
                      <Calendar className="mr-2 h-4 w-4" />
                      {format(historyEndDate, "dd MMM yy", { locale: th })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarComponent
                      mode="single"
                      selected={historyEndDate}
                      onSelect={(date) => date && setHistoryEndDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
                {/* Export Button */}
                <Button variant="outline" size="sm" onClick={exportToExcel}>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>วันที่/เวลา</TableHead>
                  <TableHead>Admin</TableHead>
                  <TableHead>ลูกค้า</TableHead>
                  <TableHead>ช่องทาง</TableHead>
                  <TableHead className="text-right">เวลาตอบ</TableHead>
                  <TableHead>สถานะ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {slowResponseHistory.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      ยังไม่มีประวัติการตอบช้า
                    </TableCell>
                  </TableRow>
                ) : (
                  slowResponseHistory.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-sm">
                        {new Date(item.createdAt).toLocaleDateString("th-TH", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                        <br />
                        <span className="text-muted-foreground text-xs">
                          {new Date(item.createdAt).toLocaleTimeString("th-TH", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">{item.adminName}</TableCell>
                      <TableCell>{item.customerName || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.channelType || "-"}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-orange-500 font-medium">
                        {formatTime(item.responseTimeSeconds)}
                      </TableCell>
                      <TableCell>
                        {item.wasWarned ? (
                          <Badge variant="destructive">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            เตือนแล้ว
                          </Badge>
                        ) : (
                          <Badge variant="secondary">บันทึก</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  )
}
