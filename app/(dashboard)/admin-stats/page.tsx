"use client"

import * as React from "react"
import { BarChart3, Loader2, Calendar, MessageSquare, Clock, Users, TrendingUp } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  Area,
  AreaChart,
  Cell,
} from "recharts"

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"

interface AdminStat {
  adminId: string
  adminName: string
  adminEmail: string
  totalMessages: number
  avgResponseTime: number
  totalResponses: number
}

interface DailyStats {
  date: string
  totalMessages: number
  totalResponses: number
  avgResponseTime: number
}

interface AdminDailyStats {
  adminId: string
  adminName: string
  dailyStats: DailyStats[]
}

interface HourlyStats {
  dayOfWeek: number
  hour: number
  count: number
  responses: number
}

interface AdminHourlyStats {
  adminId: string
  adminName: string
  hourlyStats: HourlyStats[]
}

const adminStatsApi = {
  getStats: async (startDate?: string, endDate?: string): Promise<AdminStat[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append("startDate", startDate)
    if (endDate) params.append("endDate", endDate)
    
    const res = await fetch(`${API_URL}/api/admin-stats?${params}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch stats")
    return res.json()
  },
  getDailyStats: async (startDate?: string, endDate?: string): Promise<AdminDailyStats[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append("startDate", startDate)
    if (endDate) params.append("endDate", endDate)
    
    const res = await fetch(`${API_URL}/api/admin-stats/daily?${params}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch daily stats")
    return res.json()
  },
  getHourlyStats: async (startDate?: string, endDate?: string): Promise<AdminHourlyStats[]> => {
    const params = new URLSearchParams()
    if (startDate) params.append("startDate", startDate)
    if (endDate) params.append("endDate", endDate)
    
    const res = await fetch(`${API_URL}/api/admin-stats/hourly?${params}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
    if (!res.ok) throw new Error("Failed to fetch hourly stats")
    return res.json()
  },
}

const COLORS = [
  "#6366f1", // indigo
  "#22c55e", // green
  "#f59e0b", // amber
  "#ef4444", // red
  "#06b6d4", // cyan
  "#8b5cf6", // violet
  "#ec4899", // pink
  "#14b8a6", // teal
]

const GRADIENT_COLORS = {
  primary: { start: "#6366f1", end: "#8b5cf6" },
  success: { start: "#22c55e", end: "#10b981" },
  warning: { start: "#f59e0b", end: "#fbbf24" },
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short" })
}

const formatFullDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" })
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border rounded-lg shadow-lg p-3">
        <p className="font-medium mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-background border rounded-lg shadow-lg p-3">
        <p className="font-semibold mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2 text-sm">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.fill || entry.color }}
            />
            <span className="text-muted-foreground">{entry.name}:</span>
            <span className="font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    )
  }
  return null
}

// GitHub-style contribution heatmap
const HEATMAP_COLORS = [
  "#e5e7eb", // 0 - no activity (gray)
  "#0e4429", // 1-2
  "#006d32", // 3-5
  "#26a641", // 6-10
  "#39d353", // 11+
]

const getHeatmapColor = (count: number) => {
  if (count === 0) return HEATMAP_COLORS[0]
  if (count <= 2) return HEATMAP_COLORS[1]
  if (count <= 5) return HEATMAP_COLORS[2]
  if (count <= 10) return HEATMAP_COLORS[3]
  return HEATMAP_COLORS[4]
}

const DAYS_OF_WEEK = ["จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส.", "อา."]
const DAYS_OF_WEEK_FULL = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."] // 0=Sunday
const HOURS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, '0')}:00`)
const MONTHS_TH = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

// Hourly Heatmap Component (Hour x Day of Week)
const HourlyHeatmap = ({ 
  data, 
  title = "กิจกรรมตามช่วงเวลา",
  adminName 
}: { 
  data: HourlyStats[]
  title?: string
  adminName?: string
}) => {
  const [hoveredCell, setHoveredCell] = React.useState<HourlyStats | null>(null)
  const [tooltipPos, setTooltipPos] = React.useState({ x: 0, y: 0 })

  // Create a map for quick lookup
  const dataMap = new Map<string, HourlyStats>()
  data.forEach(d => {
    dataMap.set(`${d.dayOfWeek}-${d.hour}`, d)
  })

  const handleMouseEnter = (cell: HourlyStats | null, e: React.MouseEvent) => {
    setHoveredCell(cell)
    setTooltipPos({ x: e.clientX, y: e.clientY })
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          {adminName && <p className="text-xs text-muted-foreground">{adminName}</p>}
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>น้อย</span>
          {HEATMAP_COLORS.map((color, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
          ))}
          <span>มาก</span>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <div className="inline-block">
          {/* Hour labels */}
          <div className="flex ml-10">
            {HOURS.filter((_, i) => i % 3 === 0).map((hour, i) => (
              <div key={i} className="text-xs text-muted-foreground" style={{ width: '42px' }}>
                {hour}
              </div>
            ))}
          </div>
          
          <div className="flex flex-col gap-[2px]">
            {/* Rows: Days of week (0=Sunday to 6=Saturday) */}
            {[1, 2, 3, 4, 5, 6, 0].map((dayOfWeek) => (
              <div key={dayOfWeek} className="flex items-center gap-[2px]">
                {/* Day label */}
                <div className="w-8 text-xs text-muted-foreground text-right mr-2">
                  {DAYS_OF_WEEK_FULL[dayOfWeek]}
                </div>
                {/* Columns: Hours (0-23) */}
                {Array.from({ length: 24 }).map((_, hour) => {
                  const cell = dataMap.get(`${dayOfWeek}-${hour}`)
                  const count = cell?.count || 0
                  
                  return (
                    <div
                      key={hour}
                      className="w-3 h-3 rounded-sm cursor-pointer transition-all hover:ring-1 hover:ring-white/50"
                      style={{ backgroundColor: getHeatmapColor(count) }}
                      onMouseEnter={(e) => handleMouseEnter(cell || { dayOfWeek, hour, count: 0, responses: 0 }, e)}
                      onMouseLeave={() => setHoveredCell(null)}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Tooltip */}
      {hoveredCell && (
        <div
          className="fixed z-50 bg-popover border rounded-lg shadow-lg p-2 text-sm pointer-events-none"
          style={{
            left: tooltipPos.x + 10,
            top: tooltipPos.y - 50,
          }}
        >
          <p className="font-medium">{hoveredCell.count} ข้อความ</p>
          <p className="font-medium text-green-600">{hoveredCell.responses} การตอบกลับ</p>
          <p className="text-xs text-muted-foreground">
            {DAYS_OF_WEEK_FULL[hoveredCell.dayOfWeek]} {hoveredCell.hour.toString().padStart(2, '0')}:00 - {(hoveredCell.hour + 1).toString().padStart(2, '0')}:00
          </p>
        </div>
      )}
    </div>
  )
}

interface HeatmapData {
  date: string
  count: number
  responses: number
  dayOfWeek: number
  weekIndex: number
}

const ContributionHeatmap = ({ 
  data, 
  title = "กิจกรรมการตอบข้อความ",
  adminName 
}: { 
  data: { date: string; count: number; responses?: number }[]
  title?: string
  adminName?: string
}) => {
  const [hoveredCell, setHoveredCell] = React.useState<HeatmapData | null>(null)
  const [tooltipPos, setTooltipPos] = React.useState({ x: 0, y: 0 })

  // Generate last 365 days or use provided data range
  const generateHeatmapData = (): HeatmapData[] => {
    const result: HeatmapData[] = []
    const dataMap = new Map(data.map(d => [d.date, { count: d.count, responses: d.responses || 0 }]))
    
    // Get date range from data or default to last 365 days
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 364)
    
    // Adjust start date to be a Monday
    const startDayOfWeek = startDate.getDay()
    const daysToMonday = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1
    startDate.setDate(startDate.getDate() - daysToMonday)
    
    let weekIndex = 0
    const currentDate = new Date(startDate)
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split('T')[0]
      const dayOfWeek = currentDate.getDay()
      const adjustedDayOfWeek = dayOfWeek === 0 ? 6 : dayOfWeek - 1 // Monday = 0
      
      const dayData = dataMap.get(dateStr)
      result.push({
        date: dateStr,
        count: dayData?.count || 0,
        responses: dayData?.responses || 0,
        dayOfWeek: adjustedDayOfWeek,
        weekIndex: weekIndex,
      })
      
      if (adjustedDayOfWeek === 6) {
        weekIndex++
      }
      
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    return result
  }

  const heatmapData = generateHeatmapData()
  const weeks = Math.ceil(heatmapData.length / 7) + 1

  // Get month labels - find first day of each month
  const getMonthLabels = () => {
    const labels: { month: string; weekIndex: number }[] = []
    let lastMonth = -1
    
    heatmapData.forEach((d) => {
      const date = new Date(d.date)
      const month = date.getMonth()
      const dayOfMonth = date.getDate()
      // Show month label on first occurrence of that month (day 1-7)
      if (month !== lastMonth && dayOfMonth <= 7) {
        labels.push({ month: MONTHS_TH[month], weekIndex: d.weekIndex })
        lastMonth = month
      }
    })
    
    return labels
  }

  const monthLabels = getMonthLabels()

  const handleMouseEnter = (cell: HeatmapData, e: React.MouseEvent) => {
    setHoveredCell(cell)
    setTooltipPos({ x: e.clientX, y: e.clientY })
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-medium">{title}</h3>
          {adminName && <p className="text-xs text-muted-foreground">{adminName}</p>}
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <span>น้อย</span>
          {HEATMAP_COLORS.map((color, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-sm"
              style={{ backgroundColor: color }}
            />
          ))}
          <span>มาก</span>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <div className="inline-block">
          {/* Month labels */}
          <div className="relative h-5 ml-8" style={{ width: `${weeks * 14}px` }}>
            {monthLabels.map((label, i) => (
              <div
                key={i}
                className="absolute text-xs text-muted-foreground"
                style={{ 
                  left: `${label.weekIndex * 14}px`,
                }}
              >
                {label.month}
              </div>
            ))}
          </div>
          
          <div className="flex">
            {/* Day labels */}
            <div className="flex flex-col gap-[2px] mr-2 text-xs text-muted-foreground">
              {DAYS_OF_WEEK.map((day, i) => (
                <div key={i} className="h-3 flex items-center justify-end w-6">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Heatmap grid */}
            <div className="flex gap-[2px]">
              {Array.from({ length: weeks }).map((_, weekIdx) => (
                <div key={weekIdx} className="flex flex-col gap-[2px]">
                  {Array.from({ length: 7 }).map((_, dayIdx) => {
                    const cell = heatmapData.find(
                      d => d.weekIndex === weekIdx && d.dayOfWeek === dayIdx
                    )
                    if (!cell) return <div key={dayIdx} className="w-3 h-3" />
                    
                    return (
                      <div
                        key={dayIdx}
                        className="w-3 h-3 rounded-sm cursor-pointer transition-all hover:ring-1 hover:ring-white/50"
                        style={{ backgroundColor: getHeatmapColor(cell.count) }}
                        onMouseEnter={(e) => handleMouseEnter(cell, e)}
                        onMouseLeave={() => setHoveredCell(null)}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Tooltip */}
      {hoveredCell && (
        <div
          className="fixed z-50 bg-popover border rounded-lg shadow-lg p-2 text-sm pointer-events-none"
          style={{
            left: tooltipPos.x + 10,
            top: tooltipPos.y - 50,
          }}
        >
          <p className="font-medium">{hoveredCell.count} ข้อความ</p>
          <p className="font-medium text-green-600">{hoveredCell.responses} การตอบกลับ</p>
          <p className="text-xs text-muted-foreground">
            {new Date(hoveredCell.date).toLocaleDateString("th-TH", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
      )}
    </div>
  )
}

export default function AdminStatsPage() {
  const [stats, setStats] = React.useState<AdminStat[]>([])
  const [dailyStats, setDailyStats] = React.useState<AdminDailyStats[]>([])
  const [hourlyStats, setHourlyStats] = React.useState<AdminHourlyStats[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [dateRange, setDateRange] = React.useState("7") // days

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const endDate = new Date()
      const startDate = new Date()
      startDate.setDate(startDate.getDate() - parseInt(dateRange))

      const startDateStr = startDate.toISOString().split("T")[0]
      const endDateStr = endDate.toISOString().split("T")[0]

      const [statsData, dailyData, hourlyData] = await Promise.all([
        adminStatsApi.getStats(startDateStr, endDateStr),
        adminStatsApi.getDailyStats(startDateStr, endDateStr),
        adminStatsApi.getHourlyStats(startDateStr, endDateStr),
      ])

      setStats(statsData || [])
      setDailyStats(dailyData || [])
      setHourlyStats(hourlyData || [])
    } catch (error) {
      console.error("Failed to fetch stats:", error)
    }
    setIsLoading(false)
  }

  React.useEffect(() => {
    fetchData()
  }, [dateRange])

  // Prepare data for message count bar chart (by admin)
  const messageChartData = stats.map((stat, index) => ({
    name: stat.adminName,
    messages: stat.totalMessages,
    responses: stat.totalResponses,
    fill: COLORS[index % COLORS.length],
  }))

  // Prepare data for response time bar chart (by admin)
  const responseTimeChartData = stats.map((stat, index) => ({
    name: stat.adminName,
    avgTime: Math.round(stat.avgResponseTime * 10) / 10,
    fill: COLORS[index % COLORS.length],
  }))

  // Get date range for display
  const endDate = new Date()
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - parseInt(dateRange))
  const dateRangeText = `${formatFullDate(startDate.toISOString())} - ${formatFullDate(endDate.toISOString())}`

  // Prepare data for daily line chart
  const allDates = new Set<string>()
  dailyStats.forEach((admin) => {
    admin.dailyStats.forEach((day) => {
      allDates.add(day.date)
    })
  })
  const sortedDates = Array.from(allDates).sort()

  const dailyChartData = sortedDates.map((date) => {
    const dataPoint: Record<string, string | number> = { 
      date: formatDate(date),
      fullDate: date,
    }
    dailyStats.forEach((admin) => {
      const dayData = admin.dailyStats.find((d) => d.date === date)
      dataPoint[admin.adminName] = dayData?.totalMessages || 0
    })
    return dataPoint
  })

  // Prepare daily totals bar chart data (all admins combined)
  const dailyTotalsData = sortedDates.map((date) => {
    let totalMessages = 0
    let totalResponseTime = 0
    let responseCount = 0
    dailyStats.forEach((admin) => {
      const dayData = admin.dailyStats.find((d) => d.date === date)
      if (dayData) {
        totalMessages += dayData.totalMessages
        if (dayData.avgResponseTime > 0) {
          totalResponseTime += dayData.avgResponseTime
          responseCount++
        }
      }
    })
    const avgTime = responseCount > 0 ? Math.round((totalResponseTime / responseCount) * 10) / 10 : 0
    return {
      date: formatDate(date),
      fullDate: formatFullDate(date),
      messages: totalMessages,
      avgTime: avgTime,
    }
  })

  // Prepare data for response time line chart
  const responseTimeLineData = sortedDates.map((date) => {
    const dataPoint: Record<string, string | number> = { 
      date: formatDate(date),
      fullDate: date,
    }
    dailyStats.forEach((admin) => {
      const dayData = admin.dailyStats.find((d) => d.date === date)
      dataPoint[admin.adminName] = dayData ? Math.round(dayData.avgResponseTime * 10) / 10 : 0
    })
    return dataPoint
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>กราฟการทำงาน</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <BarChart3 className="h-6 w-6" />
              กราฟการทำงานของแอดมิน
            </h1>
            <p className="text-muted-foreground">
              ดูสถิติการทำงานของแอดมินทั้งหมด
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 วันที่ผ่านมา</SelectItem>
                <SelectItem value="14">14 วันที่ผ่านมา</SelectItem>
                <SelectItem value="30">30 วันที่ผ่านมา</SelectItem>
                <SelectItem value="90">90 วันที่ผ่านมา</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {stats.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center h-64">
              <p className="text-muted-foreground">ไม่มีข้อมูลในช่วงเวลานี้</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Date Range Display */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4" />
              <span>ช่วงเวลา: {dateRangeText}</span>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-4">
              <Card className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-200 dark:border-indigo-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-indigo-500" />
                    ข้อความทั้งหมด
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
                    {stats.reduce((sum, s) => sum + s.totalMessages, 0).toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">ข้อความที่ส่ง</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 border-green-200 dark:border-green-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-500" />
                    การตอบกลับ
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-600 dark:text-green-400">
                    {stats.reduce((sum, s) => sum + s.totalResponses, 0).toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">ครั้ง</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-200 dark:border-amber-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4 text-amber-500" />
                    เวลาตอบเฉลี่ย
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-amber-600 dark:text-amber-400">
                    {stats.length > 0
                      ? Math.round(
                          (stats.reduce((sum, s) => sum + s.avgResponseTime, 0) / stats.length) * 10
                        ) / 10
                      : 0}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">นาที</p>
                </CardContent>
              </Card>
              <Card className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 border-cyan-200 dark:border-cyan-800">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Users className="h-4 w-4 text-cyan-500" />
                    จำนวนแอดมิน
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">{stats.length}</div>
                  <p className="text-xs text-muted-foreground mt-1">คน</p>
                </CardContent>
              </Card>
            </div>

            {/* GitHub-style Contribution Heatmaps */}
            <Card className="shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">กิจกรรมการตอบข้อความ</CardTitle>
                    <CardDescription>แสดงจำนวนข้อความที่ตอบในแต่ละวัน (1 ปีย้อนหลัง)</CardDescription>
                  </div>
                  <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                    <Calendar className="h-3 w-3 mr-1" />
                    Heatmap
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Hourly heatmap - Combined for all admins */}
                <HourlyHeatmap
                  data={(() => {
                    const combined = new Map<string, { count: number; responses: number }>()
                    hourlyStats.forEach((admin) => {
                      admin.hourlyStats.forEach((h) => {
                        const key = `${h.dayOfWeek}-${h.hour}`
                        const current = combined.get(key) || { count: 0, responses: 0 }
                        combined.set(key, { 
                          count: current.count + h.count,
                          responses: current.responses + h.responses
                        })
                      })
                    })
                    return Array.from(combined.entries()).map(([key, data]) => {
                      const [dayOfWeek, hour] = key.split('-').map(Number)
                      return { dayOfWeek, hour, count: data.count, responses: data.responses }
                    })
                  })()}
                  title="กิจกรรมตามช่วงเวลา (รวมทุกแอดมิน)"
                />

                {/* Individual hourly heatmaps for each admin */}
                {hourlyStats.map((admin, index) => (
                  <div key={admin.adminId} className="pt-4 border-t">
                    <HourlyHeatmap
                      data={admin.hourlyStats}
                      title={admin.adminName}
                      adminName={`แอดมิน ${index + 1}`}
                    />
                  </div>
                ))}

                <div className="pt-6 border-t">
                  <h3 className="text-sm font-medium mb-4">กิจกรรมรายวัน (365 วัน)</h3>
                </div>

                {/* Combined heatmap for all admins */}
                <ContributionHeatmap
                  data={(() => {
                    const combined = new Map<string, { count: number; responses: number }>()
                    dailyStats.forEach((admin) => {
                      admin.dailyStats.forEach((day) => {
                        const current = combined.get(day.date) || { count: 0, responses: 0 }
                        combined.set(day.date, { 
                          count: current.count + day.totalMessages,
                          responses: current.responses + (day.totalResponses || 0)
                        })
                      })
                    })
                    return Array.from(combined.entries()).map(([date, data]) => ({ 
                      date, 
                      count: data.count,
                      responses: data.responses
                    }))
                  })()}
                  title="รวมทุกแอดมิน"
                />
                
                {/* Individual heatmaps for each admin */}
                {dailyStats.map((admin, index) => (
                  <div key={admin.adminId} className="pt-4 border-t">
                    <ContributionHeatmap
                      data={admin.dailyStats.map((d) => ({ 
                        date: d.date, 
                        count: d.totalMessages,
                        responses: d.totalResponses || 0
                      }))}
                      title={admin.adminName}
                      adminName={`แอดมิน ${index + 1}`}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Charts Grid - Daily Data with Dates */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Daily Message Count Bar Chart */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">จำนวนข้อความรายวัน</CardTitle>
                      <CardDescription>จำนวนข้อความที่ตอบในแต่ละวัน (รวมทุกแอดมิน)</CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                      <Calendar className="h-3 w-3 mr-1" />
                      รายวัน
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyTotalsData} barGap={4}>
                        <defs>
                          <linearGradient id="colorMessages2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.9}/>
                            <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.9}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 10 }}
                          tickLine={false}
                          axisLine={{ stroke: '#e5e7eb' }}
                          interval={0}
                          angle={-45}
                          textAnchor="end"
                          height={50}
                        />
                        <YAxis 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-background border rounded-lg shadow-lg p-3">
                                  <p className="font-semibold mb-1">{payload[0].payload.fullDate}</p>
                                  <div className="flex items-center gap-2 text-sm">
                                    <div className="w-3 h-3 rounded-full bg-indigo-500" />
                                    <span className="text-muted-foreground">ข้อความ:</span>
                                    <span className="font-medium">{payload[0].value}</span>
                                  </div>
                                </div>
                              )
                            }
                            return null
                          }}
                          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                        />
                        <Bar dataKey="messages" name="ข้อความ" fill="url(#colorMessages2)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Daily Response Time Bar Chart */}
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">เวลาตอบเฉลี่ยรายวัน</CardTitle>
                      <CardDescription>ระยะเวลาเฉลี่ยในการตอบกลับลูกค้าแต่ละวัน (นาที)</CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                      <Clock className="h-3 w-3 mr-1" />
                      นาที
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dailyTotalsData} barGap={4}>
                        <defs>
                          <linearGradient id="colorTime2" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.9}/>
                            <stop offset="95%" stopColor="#fbbf24" stopOpacity={0.9}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 10 }}
                          tickLine={false}
                          axisLine={{ stroke: '#e5e7eb' }}
                          interval={0}
                          angle={-45}
                          textAnchor="end"
                          height={50}
                        />
                        <YAxis 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          unit=" นาที"
                        />
                        <Tooltip 
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              return (
                                <div className="bg-background border rounded-lg shadow-lg p-3">
                                  <p className="font-semibold mb-1">{payload[0].payload.fullDate}</p>
                                  <div className="flex items-center gap-2 text-sm">
                                    <div className="w-3 h-3 rounded-full bg-amber-500" />
                                    <span className="text-muted-foreground">เวลาเฉลี่ย:</span>
                                    <span className="font-medium">{payload[0].value} นาที</span>
                                  </div>
                                </div>
                              )
                            }
                            return null
                          }}
                          cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                        />
                        <Bar dataKey="avgTime" name="เวลาเฉลี่ย" fill="url(#colorTime2)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Daily Messages Area Chart */}
            {dailyChartData.length > 0 && (
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">จำนวนข้อความรายวัน</CardTitle>
                      <CardDescription>แนวโน้มจำนวนข้อความที่ตอบในแต่ละวัน</CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      รายวัน
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyChartData}>
                        <defs>
                          {dailyStats.map((admin, index) => (
                            <linearGradient key={admin.adminId} id={`colorArea${index}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.3}/>
                              <stop offset="95%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0}/>
                            </linearGradient>
                          ))}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={{ stroke: '#e5e7eb' }}
                          interval="preserveStartEnd"
                        />
                        <YAxis 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend 
                          wrapperStyle={{ paddingTop: 16 }}
                          iconType="circle"
                        />
                        {dailyStats.map((admin, index) => (
                          <Area
                            key={admin.adminId}
                            type="monotone"
                            dataKey={admin.adminName}
                            stroke={COLORS[index % COLORS.length]}
                            strokeWidth={2}
                            fill={`url(#colorArea${index})`}
                            dot={{ r: 3, fill: COLORS[index % COLORS.length] }}
                            activeDot={{ r: 5, strokeWidth: 2 }}
                          />
                        ))}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Daily Response Time Line Chart */}
            {responseTimeLineData.length > 0 && (
              <Card className="shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-lg">เวลาตอบเฉลี่ยรายวัน</CardTitle>
                      <CardDescription>แนวโน้มเวลาตอบเฉลี่ยในแต่ละวัน (นาที)</CardDescription>
                    </div>
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                      <Clock className="h-3 w-3 mr-1" />
                      นาที
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[320px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={responseTimeLineData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                        <XAxis 
                          dataKey="date" 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={{ stroke: '#e5e7eb' }}
                          interval="preserveStartEnd"
                        />
                        <YAxis 
                          tick={{ fontSize: 11 }}
                          tickLine={false}
                          axisLine={false}
                          unit=" นาที"
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend 
                          wrapperStyle={{ paddingTop: 16 }}
                          iconType="circle"
                        />
                        {dailyStats.map((admin, index) => (
                          <Line
                            key={admin.adminId}
                            type="monotone"
                            dataKey={admin.adminName}
                            stroke={COLORS[index % COLORS.length]}
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: COLORS[index % COLORS.length], strokeWidth: 2, stroke: '#fff' }}
                            activeDot={{ r: 6, strokeWidth: 2 }}
                          />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Admin Stats Table */}
            <Card className="shadow-sm">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">รายละเอียดแอดมิน</CardTitle>
                    <CardDescription>สรุปผลการทำงานของแอดมินแต่ละคน</CardDescription>
                  </div>
                  <Badge variant="secondary" className="bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300">
                    <Users className="h-3 w-3 mr-1" />
                    {stats.length} คน
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50">
                        <th className="text-left p-3 font-semibold">ชื่อ</th>
                        <th className="text-left p-3 font-semibold">อีเมล</th>
                        <th className="text-right p-3 font-semibold">ข้อความ</th>
                        <th className="text-right p-3 font-semibold">การตอบกลับ</th>
                        <th className="text-right p-3 font-semibold">เวลาเฉลี่ย</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.map((stat, index) => (
                        <tr key={stat.adminId} className="border-b hover:bg-muted/30 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full" 
                                style={{ backgroundColor: COLORS[index % COLORS.length] }}
                              />
                              <span className="font-medium">{stat.adminName}</span>
                            </div>
                          </td>
                          <td className="p-3 text-muted-foreground">{stat.adminEmail}</td>
                          <td className="p-3 text-right">
                            <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                              {stat.totalMessages.toLocaleString()}
                            </Badge>
                          </td>
                          <td className="p-3 text-right">
                            <Badge variant="secondary" className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                              {stat.totalResponses.toLocaleString()}
                            </Badge>
                          </td>
                          <td className="p-3 text-right">
                            <Badge variant="secondary" className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                              {Math.round(stat.avgResponseTime * 10) / 10} นาที
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </>
  )
}
