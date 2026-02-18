"use client"

import * as React from "react"
import { Package, AlertTriangle, TrendingUp, TrendingDown, BarChart3, PackageX, ArrowDownToLine, ArrowUpFromLine } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import Link from "next/link"
import { inventoryApi, type InventoryDashboard } from "@/lib/api"

export default function InvDashboardPage() {
  const [stats, setStats] = React.useState<InventoryDashboard | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      const res = await inventoryApi.dashboard()
      if (res.data) setStats(res.data)
      setIsLoading(false)
    }
    fetchData()
  }, [])

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>คลังสินค้า Dashboard</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">คลังสินค้า Dashboard</h1>
          <p className="text-muted-foreground">ภาพรวมสินค้าและสต็อก</p>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : stats ? (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">สินค้าทั้งหมด</CardTitle>
                  <Package className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{formatNum(stats.totalItems)}</div>
                  <p className="text-xs text-muted-foreground">รายการ</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">มูลค่าคลัง</CardTitle>
                  <BarChart3 className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatPrice(stats.totalValue)}</div>
                  <p className="text-xs text-muted-foreground">ต้นทุนรวม</p>
                </CardContent>
              </Card>
              <Card className={stats.lowStockCount > 0 ? "border-orange-300" : ""}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">สินค้าใกล้หมด</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.lowStockCount > 0 ? "text-orange-600" : ""}`}>{stats.lowStockCount}</div>
                  <p className="text-xs text-muted-foreground">รายการ</p>
                </CardContent>
              </Card>
              <Card className={stats.outOfStockCount > 0 ? "border-red-300" : ""}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">สินค้าหมด</CardTitle>
                  <PackageX className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.outOfStockCount > 0 ? "text-red-600" : ""}`}>{stats.outOfStockCount}</div>
                  <p className="text-xs text-muted-foreground">รายการ</p>
                </CardContent>
              </Card>
            </div>

            {/* Stock In/Out this month */}
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">รับเข้าเดือนนี้</CardTitle>
                  <ArrowDownToLine className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{formatPrice(stats.totalStockIn)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">จ่ายออกเดือนนี้</CardTitle>
                  <ArrowUpFromLine className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatPrice(stats.totalStockOut)}</div>
                </CardContent>
              </Card>
            </div>

            {/* Low Stock Alert */}
            {stats.lowStockItems && stats.lowStockItems.length > 0 && (
              <Card className="border-orange-200">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-orange-600">
                    <AlertTriangle className="h-5 w-5" /> สินค้าใกล้หมด
                  </CardTitle>
                  <CardDescription>สินค้าที่มีจำนวนต่ำกว่าขั้นต่ำ</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {stats.lowStockItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div>
                          <p className="font-medium">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.sku ? `SKU: ${item.sku}` : ""} {item.categoryName ? `· ${item.categoryName}` : ""}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-orange-600">{formatNum(item.currentStock)} {item.unit}</p>
                          <p className="text-xs text-muted-foreground">ขั้นต่ำ: {formatNum(item.minStock)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Top Moving Items */}
            {stats.topMovingItems && stats.topMovingItems.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" /> สินค้าเคลื่อนไหวมากที่สุด
                  </CardTitle>
                  <CardDescription>เดือนนี้ (จ่ายออก)</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {stats.topMovingItems.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between py-2 border-b last:border-0">
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-bold text-muted-foreground w-6">#{idx + 1}</span>
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="text-xs text-muted-foreground">{item.sku ? `SKU: ${item.sku}` : ""}</p>
                          </div>
                        </div>
                        <span className="font-semibold">{formatNum(item.quantity)} {item.unit}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Links */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Link href="/inv-items">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <Package className="h-8 w-8 text-blue-500" />
                    <div>
                      <p className="font-medium">สินค้า</p>
                      <p className="text-xs text-muted-foreground">จัดการรายการ</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/inv-movements">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <TrendingDown className="h-8 w-8 text-green-500" />
                    <div>
                      <p className="font-medium">รับเข้า/จ่ายออก</p>
                      <p className="text-xs text-muted-foreground">เคลื่อนไหวสต็อก</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/inv-stock-count">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <BarChart3 className="h-8 w-8 text-purple-500" />
                    <div>
                      <p className="font-medium">ตรวจนับ</p>
                      <p className="text-xs text-muted-foreground">ตรวจนับสต็อก</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
              <Link href="/inv-items?lowStock=true">
                <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                  <CardContent className="flex items-center gap-3 p-4">
                    <AlertTriangle className="h-8 w-8 text-orange-500" />
                    <div>
                      <p className="font-medium">สินค้าใกล้หมด</p>
                      <p className="text-xs text-muted-foreground">{stats.lowStockCount} รายการ</p>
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
