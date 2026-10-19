"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowDownRight, ArrowUpRight, BarChart3, HandCoins, PlusCircle, Receipt, Wallet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { RecordPaymentDialog } from "@/components/record-payment-dialog"
import { paymentMethodLabel } from "@/lib/payment-methods"
import { financeApi, type FinanceDashboardStats } from "@/lib/api"

const formatPrice = (p: number) =>
  new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]
const formatMonth = (m: string) => MONTHS[parseInt(m.split("-")[1]) - 1] || m

function Breakdown({ title, rows, color, labelOf }: {
  title: string
  rows: { label: string; total: number }[]
  color: string
  labelOf?: (label: string) => string
}) {
  const max = Math.max(...rows.map((r) => r.total), 1)
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">ยังไม่มีรายการเดือนนี้</p>
        ) : rows.map((r) => (
          <div key={r.label} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{labelOf ? labelOf(r.label) : r.label}</span>
              <span className="font-medium">{formatPrice(r.total)}</span>
            </div>
            <div className="h-2 rounded-full bg-muted">
              <div className={`h-2 rounded-full ${color}`} style={{ width: `${(r.total / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

export default function ERPDashboardPage() {
  const [stats, setStats] = React.useState<FinanceDashboardStats | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [showRecord, setShowRecord] = React.useState(false)

  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    const res = await financeApi.dashboard()
    if (res.data) setStats(res.data)
    setIsLoading(false)
  }, [])

  React.useEffect(() => { fetchData() }, [fetchData])

  const maxBar = stats ? Math.max(...(stats.monthlyTrend || []).map((m) => Math.max(m.income, m.expense)), 1) : 1

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ภาพรวมการเงิน</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">ภาพรวมการเงิน</h1>
            <p className="text-muted-foreground">
              เงินเข้า-ออกของคลินิกทั้งหมดอยู่ที่นี่ — คอร์ส, ค่ารักษา, สินค้า/ยา, มัดจำ และค่ามือหมอ
            </p>
          </div>
          <Button size="lg" onClick={() => setShowRecord(true)}>
            <PlusCircle className="h-5 w-5 mr-2" />บันทึกรับเงิน / จ่ายเงิน
          </Button>
        </div>

        <Card className="bg-muted/40">
          <CardContent className="p-4 text-sm text-muted-foreground">
            <span className="font-medium text-foreground">ลูกค้าโอนเงินมาแล้ว บันทึกตรงไหน?</span>{" "}
            กด "บันทึกรับเงิน" ด้านบน หรือกดปุ่มเดียวกันในแชตของลูกค้าคนนั้น (แนบสลิปได้) ·
            ซื้อคอร์สและปิด Visit ในหน้า OPD ระบบบันทึกให้เอง ไม่ต้องบันทึกซ้ำ
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">เงินเข้าวันนี้</CardTitle>
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent><div className="text-2xl font-bold text-green-600">{formatPrice(stats.todayIncome)}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">เงินเข้าเดือนนี้</CardTitle>
                  <ArrowUpRight className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent><div className="text-2xl font-bold text-green-600">{formatPrice(stats.monthIncome)}</div></CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">เงินออกเดือนนี้</CardTitle>
                  <ArrowDownRight className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatPrice(stats.monthExpense)}</div>
                  <p className="mt-1 text-xs text-muted-foreground">วันนี้ {formatPrice(stats.todayExpense)}</p>
                </CardContent>
              </Card>
              <Card className="border-2 border-primary/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">คงเหลือสุทธิเดือนนี้</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.monthNet >= 0 ? "text-green-600" : "text-red-600"}`}>{formatPrice(stats.monthNet)}</div>
                  <p className="mt-1 text-xs text-muted-foreground">ปีนี้ {formatPrice(stats.yearNet)}</p>
                </CardContent>
              </Card>
            </div>

            {stats.pendingDoctorFee > 0 && (
              <Card className="border-orange-300">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <HandCoins className="h-8 w-8 text-orange-500" />
                    <div>
                      <p className="font-medium">ค่ามือหมอค้างจ่าย {formatPrice(stats.pendingDoctorFee)}</p>
                      <p className="text-xs text-muted-foreground">เกิดจากการตัดคอร์สและปิด Visit — ยังไม่นับเป็นรายจ่ายจนกว่าจะกดจ่าย</p>
                    </div>
                  </div>
                  <Button asChild variant="outline"><Link href="/doctor-fees">ไปจ่ายค่ามือ</Link></Button>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-4 md:grid-cols-3">
              <Breakdown title="เงินเข้าเดือนนี้ แยกตามประเภท" rows={stats.incomeBySource || []} color="bg-green-500" />
              <Breakdown title="เงินเข้าเดือนนี้ แยกตามวิธีชำระ" rows={stats.incomeByMethod || []} color="bg-blue-500" labelOf={paymentMethodLabel} />
              <Breakdown title="เงินออกเดือนนี้ แยกตามหมวด" rows={stats.expenseByCategory || []} color="bg-red-400" />
            </div>

            {stats.monthlyTrend && stats.monthlyTrend.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BarChart3 className="h-5 w-5" />แนวโน้ม 6 เดือน</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {stats.monthlyTrend.map((m) => (
                    <div key={m.month} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium">{formatMonth(m.month)}</span>
                        <span className={m.net >= 0 ? "text-green-600" : "text-red-600"}>สุทธิ {formatPrice(m.net)}</span>
                      </div>
                      <div className="h-3 rounded-sm bg-green-500" style={{ width: `${(m.income / maxBar) * 100}%`, minWidth: m.income > 0 ? 4 : 0 }} />
                      <div className="h-3 rounded-sm bg-red-400" style={{ width: `${(m.expense / maxBar) * 100}%`, minWidth: m.expense > 0 ? 4 : 0 }} />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>เข้า {formatPrice(m.income)}</span><span>ออก {formatPrice(m.expense)}</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2"><Receipt className="h-5 w-5" />รายการล่าสุด</CardTitle>
                  <CardDescription>10 รายการล่าสุด</CardDescription>
                </div>
                <div className="flex gap-3 text-sm">
                  <Link href="/erp-payments" className="text-primary hover:underline">รายการรับเงิน</Link>
                  <Link href="/erp-finance" className="text-primary hover:underline">รับ-จ่ายทั้งหมด</Link>
                </div>
              </CardHeader>
              <CardContent>
                {stats.recentTransactions && stats.recentTransactions.length > 0 ? (
                  <div className="space-y-2">
                    {stats.recentTransactions.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between border-b py-2 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className={`h-2 w-2 rounded-full ${tx.type === "income" ? "bg-green-500" : "bg-red-500"}`} />
                          <div>
                            <p className="text-sm font-medium">{tx.description || "-"}</p>
                            <p className="text-xs text-muted-foreground">{tx.categoryName || "ไม่ระบุหมวด"} · {paymentMethodLabel(tx.paymentMethod || "cash")} · {tx.transactionDate}</p>
                          </div>
                        </div>
                        <span className={`font-semibold ${tx.type === "income" ? "text-green-600" : "text-red-600"}`}>
                          {tx.type === "income" ? "+" : "-"}{formatPrice(tx.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-4 text-center text-muted-foreground">ยังไม่มีรายการ</p>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="text-center py-12 text-muted-foreground">ไม่สามารถโหลดข้อมูลได้</div>
        )}
      </div>

      <RecordPaymentDialog open={showRecord} onOpenChange={setShowRecord} onSaved={fetchData} />
    </>
  )
}
