"use client"

import * as React from "react"
import { Car, Wrench, Users, Package, CalendarDays, AlertTriangle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { carDashboardApi, type CarDashboard } from "@/lib/api"

export default function CarDashboardPage() {
  const [data, setData] = React.useState<CarDashboard | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    carDashboardApi.get().then(res => {
      if (res.data) setData(res.data)
      setIsLoading(false)
    })
  }, [])

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)

  if (isLoading) return <div className="p-6 text-center text-muted-foreground">กำลังโหลด...</div>

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>Dashboard รถ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>
      <div className="flex-1 p-6 space-y-6">
        <h1 className="text-2xl font-bold">Dashboard โชว์รูม & ศูนย์ซ่อม</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <Car className="h-8 w-8 mx-auto text-blue-500 mb-2" />
              <p className="text-xs text-muted-foreground">รถทั้งหมด</p>
              <p className="text-2xl font-bold">{data?.totalCars || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-green-200">
            <CardContent className="p-4 text-center">
              <Car className="h-8 w-8 mx-auto text-green-500 mb-2" />
              <p className="text-xs text-muted-foreground">พร้อมขาย</p>
              <p className="text-2xl font-bold text-green-600">{data?.availableCars || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-orange-200">
            <CardContent className="p-4 text-center">
              <CalendarDays className="h-8 w-8 mx-auto text-orange-500 mb-2" />
              <p className="text-xs text-muted-foreground">จองแล้ว</p>
              <p className="text-2xl font-bold text-orange-600">{data?.reservedCars || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-purple-200">
            <CardContent className="p-4 text-center">
              <Car className="h-8 w-8 mx-auto text-purple-500 mb-2" />
              <p className="text-xs text-muted-foreground">ขายแล้ว</p>
              <p className="text-2xl font-bold text-purple-600">{data?.soldCars || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-yellow-200">
            <CardContent className="p-4 text-center">
              <Wrench className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
              <p className="text-xs text-muted-foreground">เข้าซ่อม</p>
              <p className="text-2xl font-bold text-yellow-600">{data?.serviceCars || 0}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <CalendarDays className="h-8 w-8 mx-auto text-blue-500 mb-2" />
              <p className="text-xs text-muted-foreground">จองค้าง</p>
              <p className="text-2xl font-bold">{data?.pendingBookings || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Wrench className="h-8 w-8 mx-auto text-red-500 mb-2" />
              <p className="text-xs text-muted-foreground">งานซ่อมค้าง</p>
              <p className="text-2xl font-bold text-red-600">{data?.activeJobs || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Package className="h-8 w-8 mx-auto text-teal-500 mb-2" />
              <p className="text-xs text-muted-foreground">มูลค่าอะไหล่</p>
              <p className="text-lg font-bold">{formatPrice(data?.totalPartsValue || 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <AlertTriangle className="h-8 w-8 mx-auto text-red-400 mb-2" />
              <p className="text-xs text-muted-foreground">อะไหล่ใกล้หมด</p>
              <p className="text-2xl font-bold text-red-500">{data?.lowStockParts || 0}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="h-8 w-8 mx-auto text-indigo-500 mb-2" />
              <p className="text-xs text-muted-foreground">ลูกค้ารถ</p>
              <p className="text-2xl font-bold">{data?.totalCustomers || 0}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  )
}
