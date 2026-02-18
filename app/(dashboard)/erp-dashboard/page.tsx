"use client"

import * as React from "react"
import { DollarSign, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, CreditCard, Wallet, BarChart3, Receipt } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import Link from "next/link"
import { financeApi, type FinanceDashboardStats, type FinanceTransaction } from "@/lib/api"

export default function ERPDashboardPage() {
  const [stats, setStats] = React.useState<FinanceDashboardStats | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const res = await financeApi.dashboard()
      if (res.data) setStats(res.data)
      setIsLoading(false)
    }
    fetchData()
  }, [])

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatMonth = (m: string) => {
    const [, mo] = m.split("-")
    const months = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
    return months[parseInt(mo) - 1] || mo
  }

  const maxBar = stats ? Math.max(...(stats.monthlyTrend || []).map(m => Math.max(m.income, m.expense)), 1) : 1

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ERP Dashboard</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">ERP Dashboard</h1>
          <p className="text-muted-foreground">ภาพรวมการเงินและธุรกิจ</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : stats ? (
          <>
            {/* Today */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">รายรับวันนี้</CardTitle>
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatPrice(stats.todayIncome)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">รายจ่ายวันนี้</CardTitle>
                  <ArrowDownRight className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatPrice(stats.todayExpense)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">รายรับเดือนนี้</CardTitle>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatPrice(stats.monthIncome)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">รายจ่ายเดือนนี้</CardTitle>
                  <TrendingDown className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatPrice(stats.monthExpense)}</div>
                </CardContent>
              </Card>
            </div>

            {/* Net Profit Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-2 border-primary/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">กำไรสุทธิเดือนนี้</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${stats.monthNet >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {formatPrice(stats.monthNet)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">รายรับปีนี้</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatPrice(stats.yearIncome)}</div>
                  <p className="text-xs text-muted-foreground mt-1">รายจ่าย {formatPrice(stats.yearExpense)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">กำไรสุทธิปีนี้</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.yearNet >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {formatPrice(stats.yearNet)}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Monthly Trend Chart */}
            {stats.monthlyTrend && stats.monthlyTrend.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" /> แนวโน้มรายเดือน</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.monthlyTrend.map((m) => (
                      <div key={m.month} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">{formatMonth(m.month)}</span>
                          <span className={m.net >= 0 ? "text-green-600" : "text-red-600"}>
                            สุทธิ {formatPrice(m.net)}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <div className="h-4 bg-green-500 rounded-sm transition-all" style={{ width: `${(m.income / maxBar) * 100}%`, minWidth: m.income > 0 ? "4px" : "0" }} />
                        </div>
                        <div className="flex gap-1">
                          <div className="h-4 bg-red-400 rounded-sm transition-all" style={{ width: `${(m.expense / maxBar) * 100}%`, minWidth: m.expense > 0 ? "4px" : "0" }} />
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>รายรับ {formatPrice(m.income)}</span>
                          <span>รายจ่าย {formatPrice(m.expense)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-4 mt-4 text-xs">
                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-green-500 rounded-sm" /> รายรับ</div>
                    <div className="flex items-center gap-1"><div className="w-3 h-3 bg-red-400 rounded-sm" /> รายจ่าย</div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Transactions */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5" /> รายการล่าสุด</CardTitle>
                  <CardDescription>10 รายการล่าสุด</CardDescription>
                </div>
                <Link href="/erp-finance" className="text-sm text-primary hover:underline">ดูทั้งหมด</Link>
              </CardHeader>
              <CardContent>
                {stats.recentTransactions && stats.recentTransactions.length > 0 ? (
                  <div className="space-y-2">
                    {stats.recentTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex items-center gap-3">
                          <div className={`w-2 h-2 rounded-full ${tx.type === "income" ? "bg-green-500" : "bg-red-500"}`} />
                          <div>
                            <p className="text-sm font-medium">{tx.description || "-"}</p>
                            <p className="text-xs text-muted-foreground">{tx.categoryName || "ไม่ระบุหมวด"} · {tx.transactionDate}</p>
                          </div>
                        </div>
                        <span className={`font-semibold ${tx.type === "income" ? "text-green-600" : "text-red-600"}`}>
                          {tx.type === "income" ? "+" : "-"}{formatPrice(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-4">ยังไม่มีรายการ</p>
                )}
              </CardContent>
            </Card>

            {/* Quick Links */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link href="/erp-finance">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <DollarSign className="h-8 w-8 text-green-500" />
                    <div>
                      <p className="font-medium">รายรับ-รายจ่าย</p>
                      <p className="text-xs text-muted-foreground">บันทึกรายการ</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/erp-payments">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <CreditCard className="h-8 w-8 text-blue-500" />
                    <div>
                      <p className="font-medium">ชำระเงิน</p>
                      <p className="text-xs text-muted-foreground">บันทึกการรับเงิน</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/erp-settlement">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <Wallet className="h-8 w-8 text-purple-500" />
                    <div>
                      <p className="font-medium">สรุปยอดรายวัน</p>
                      <p className="text-xs text-muted-foreground">ปิดยอดประจำวัน</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/erp-bank-accounts">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <BarChart3 className="h-8 w-8 text-orange-500" />
                    <div>
                      <p className="font-medium">บัญชีธนาคาร</p>
                      <p className="text-xs text-muted-foreground">จัดการบัญชี</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">ไม่สามารถโหลดข้อมูลได้</div>
        )}
      </div>
    </>
  )
}
