"use client"

import * as React from "react"
import Link from "next/link"
import { Car, Wrench, Users, Package, CalendarDays, AlertTriangle, RefreshCw, Building2, ArrowUpRight, ClipboardList } from "lucide-react"
import { Button } from "@/components/ui/button"
import { carDashboardApi, type CarDashboard } from "@/lib/api"
import { thb, num } from "@/lib/car-format"
import { CarPage, Stat, EmptyState, type Tone } from "@/components/car/kit"

const lot: { key: keyof CarDashboard; label: string; tone: Tone }[] = [
  { key: "availableCars", label: "พร้อมขาย", tone: "green" },
  { key: "reservedCars", label: "จองแล้ว", tone: "orange" },
  { key: "serviceCars", label: "เข้าซ่อม", tone: "amber" },
  { key: "soldCars", label: "ขายแล้ว", tone: "violet" },
]

const shortcuts = [
  { href: "/cars", label: "รถในสต็อก", hint: "ราคา · สถานะ · ไมล์", icon: Car },
  { href: "/car-bookings", label: "จองรถ", hint: "มัดจำ · ส่งมอบ", icon: CalendarDays },
  { href: "/service-jobs", label: "งานซ่อม / อู่สี", hint: "บอร์ดงานในอู่", icon: Wrench },
  { href: "/car-parts", label: "อะไหล่", hint: "สต็อก · จุดสั่งซื้อ", icon: Package },
  { href: "/car-customers", label: "ลูกค้า", hint: "ติดต่อ · LINE", icon: Users },
  { href: "/showrooms", label: "โชว์รูม / สาขา", hint: "ที่ตั้ง · เบอร์โทร", icon: Building2 },
]

export default function CarDashboardPage() {
  const [data, setData] = React.useState<CarDashboard | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [failed, setFailed] = React.useState(false)

  const load = React.useCallback(async () => {
    setIsLoading(true)
    const res = await carDashboardApi.get()
    if (res.data) { setData(res.data); setFailed(false) } else setFailed(true)
    setIsLoading(false)
  }, [])
  React.useEffect(() => { load() }, [load])

  const total = data?.totalCars || 0
  const counted = lot.reduce((s, l) => s + ((data?.[l.key] as number) || 0), 0)
  const other = Math.max(total - counted, 0)
  const today = new Date().toLocaleDateString("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  return (
    <CarPage
      crumb="Dashboard รถ"
      kicker={today}
      title="ภาพรวมโชว์รูม & ศูนย์ซ่อม"
      subtitle="สถานะรถในลาน งานค้างในอู่ และอะไหล่ที่ต้องสั่งเพิ่ม ในหน้าเดียว"
      actions={
        <Button variant="outline" onClick={load} disabled={isLoading}
          className="car-body h-10 rounded-full bg-transparent" style={{ borderColor: "var(--car-line)" }}>
          <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} /> รีเฟรช
        </Button>
      }
    >
      {failed && !data ? (
        <EmptyState icon={<AlertTriangle />} title="โหลดข้อมูลไม่สำเร็จ" hint="ตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง"
          action={<Button onClick={load}>ลองอีกครั้ง</Button>} />
      ) : (
        <>
          {/* Lot overview */}
          <section className="car-card car-rise overflow-hidden" style={{ ["--i" as string]: 1 }} aria-label="ภาพรวมรถในลาน">
            <div className="flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
              <div>
                <p className="car-display text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: "var(--car-muted)" }}>รถทั้งหมดในระบบ</p>
                <p className="car-display car-mono mt-1 text-6xl font-bold leading-none sm:text-7xl">
                  {isLoading ? "–" : num(total)}
                  <span className="ml-2 text-lg font-medium" style={{ color: "var(--car-muted)" }}>คัน</span>
                </p>
              </div>
              <Link href="/cars" className="car-body inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline">
                ดูรถทั้งหมด <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <div className="px-5 sm:px-6">
              <div className="flex h-5 w-full gap-[3px] overflow-hidden rounded-md" role="img"
                aria-label={lot.map(l => `${l.label} ${data?.[l.key] ?? 0}`).join(", ")}>
                {total === 0
                  ? <div className="h-full w-full" style={{ background: "var(--car-line-soft)" }} />
                  : <>
                    {lot.map((l, i) => {
                      const v = (data?.[l.key] as number) || 0
                      return v > 0 && (
                        <div key={l.key} data-tone={l.tone} className="car-tone-bg car-grow h-full rounded-[3px]"
                          style={{ flexGrow: v, ["--i" as string]: i }} title={`${l.label} ${v}`} />
                      )
                    })}
                    {other > 0 && <div className="car-grow h-full rounded-[3px]" style={{ flexGrow: other, background: "var(--car-line)" }} title={`รอตรวจ/อื่นๆ ${other}`} />}
                  </>}
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-px p-5 pt-5 sm:grid-cols-4 sm:p-6 sm:pt-5">
              {lot.map(l => {
                const v = (data?.[l.key] as number) || 0
                const pct = total ? Math.round((v / total) * 100) : 0
                return (
                  <div key={l.key} data-tone={l.tone} className="py-1 pr-3">
                    <dt className="flex items-center gap-2 text-sm" style={{ color: "var(--car-muted)" }}>
                      <span className="car-tone-bg size-2 rounded-full" />{l.label}
                    </dt>
                    <dd className="car-display car-mono mt-1 text-3xl font-semibold">
                      {isLoading ? "–" : num(v)}<span className="ml-1.5 text-xs font-normal" style={{ color: "var(--car-muted)" }}>{pct}%</span>
                    </dd>
                  </div>
                )
              })}
            </dl>
          </section>

          {/* Operations */}
          <section aria-label="งานที่ต้องจัดการ" className="space-y-3">
            <h2 className="car-display text-sm font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--car-muted)" }}>งานที่ต้องจัดการ</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
              <Stat index={2} href="/car-bookings" tone="blue" icon={<CalendarDays />} label="จองค้างดำเนินการ" value={isLoading ? "–" : num(data?.pendingBookings || 0)} hint="รอยืนยัน / ส่งมอบ" />
              <Stat index={3} href="/service-jobs" tone="orange" icon={<ClipboardList />} label="งานซ่อมค้าง" value={isLoading ? "–" : num(data?.activeJobs || 0)} hint="กำลังทำ + รอคิว" />
              <Stat index={4} href="/car-parts" tone="red" icon={<AlertTriangle />} emphasis={(data?.lowStockParts || 0) > 0}
                label="อะไหล่ใกล้หมด" value={isLoading ? "–" : num(data?.lowStockParts || 0)}
                hint={(data?.lowStockParts || 0) > 0 ? "ต้องสั่งเพิ่ม" : "สต็อกปกติ"} />
              <Stat index={5} href="/car-parts" tone="teal" icon={<Package />} label="มูลค่าอะไหล่" value={isLoading ? "–" : thb(data?.totalPartsValue || 0)} hint="ตามราคาทุน" />
              <Stat index={6} href="/car-customers" tone="violet" icon={<Users />} label="ลูกค้ารถ" value={isLoading ? "–" : num(data?.totalCustomers || 0)} hint="ในฐานข้อมูล" />
            </div>
          </section>

          {/* Shortcuts */}
          <section aria-label="ทางลัด" className="space-y-3">
            <h2 className="car-display text-sm font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--car-muted)" }}>ไปที่</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {shortcuts.map((s, i) => (
                <Link key={s.href} href={s.href} style={{ ["--i" as string]: i + 7 }}
                  className="car-card car-rise group flex items-center gap-4 p-4 transition-colors hover:border-[color:var(--car-accent)]">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl transition-colors group-hover:bg-[var(--car-accent)] group-hover:text-[color:var(--car-accent-ink)]"
                    style={{ background: "var(--car-line-soft)" }}>
                    <s.icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="car-display block font-semibold">{s.label}</span>
                    <span className="block text-xs" style={{ color: "var(--car-muted)" }}>{s.hint}</span>
                  </span>
                  <ArrowUpRight className="size-4 opacity-40 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </CarPage>
  )
}
