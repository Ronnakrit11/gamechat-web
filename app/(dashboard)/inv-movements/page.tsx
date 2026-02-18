"use client"

import * as React from "react"
import { Plus, ArrowDownToLine, ArrowUpFromLine, RefreshCw, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  stockMovementApi, inventoryApi,
  type StockMovement, type InventoryItem,
} from "@/lib/api"

const typeLabels: Record<string, string> = { in: "รับเข้า", out: "จ่ายออก", adjustment: "ปรับปรุง" }
const typeColors: Record<string, string> = { in: "bg-green-100 text-green-700", out: "bg-red-100 text-red-700", adjustment: "bg-blue-100 text-blue-700" }

export default function InvMovementsPage() {
  const [movements, setMovements] = React.useState<StockMovement[]>([])
  const [items, setItems] = React.useState<InventoryItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showDialog, setShowDialog] = React.useState(false)
  const [filterType, setFilterType] = React.useState("all")

  const [form, setForm] = React.useState({
    itemId: "", type: "in" as string, quantity: "", unitCost: "",
    lotNumber: "", expiryDate: "", supplier: "", reason: "", notes: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [movRes, itemRes] = await Promise.all([
      stockMovementApi.list({ type: filterType !== "all" ? filterType : undefined }),
      inventoryApi.list(),
    ])
    if (movRes.data) setMovements(movRes.data)
    if (itemRes.data) setItems(itemRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterType])

  const handleCreate = (type: string) => {
    setForm({ itemId: "", type, quantity: "", unitCost: "", lotNumber: "", expiryDate: "", supplier: "", reason: "", notes: "" })
    setShowDialog(true)
  }

  const handleSave = async () => {
    if (!form.itemId || form.itemId === "none") { toast.error("กรุณาเลือกสินค้า"); return }
    if (!form.quantity || parseFloat(form.quantity) <= 0) { toast.error("กรุณากรอกจำนวน"); return }

    const res = await stockMovementApi.create({
      itemId: form.itemId,
      type: form.type,
      quantity: parseFloat(form.quantity),
      unitCost: parseFloat(form.unitCost) || 0,
      lotNumber: form.lotNumber || undefined,
      expiryDate: form.expiryDate || undefined,
      supplier: form.supplier || undefined,
      reason: form.reason || undefined,
      notes: form.notes || undefined,
    })
    if (res.error) { toast.error("บันทึกไม่สำเร็จ: " + res.error); return }
    toast.success("บันทึกสำเร็จ")
    setShowDialog(false)
    fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)
  const formatDate = (d: string) => { try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d } }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>รับเข้า/จ่ายออก</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">รับเข้า/จ่ายออก</h1>
            <p className="text-muted-foreground">บันทึกการเคลื่อนไหวสต็อก</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => handleCreate("in")} className="bg-green-600 hover:bg-green-700">
              <ArrowDownToLine className="h-4 w-4 mr-2" /> รับเข้า
            </Button>
            <Button onClick={() => handleCreate("out")} variant="destructive">
              <ArrowUpFromLine className="h-4 w-4 mr-2" /> จ่ายออก
            </Button>
            <Button onClick={() => handleCreate("adjustment")} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" /> ปรับปรุง
            </Button>
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant={filterType === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterType("all")}>ทั้งหมด</Button>
          <Button variant={filterType === "in" ? "default" : "outline"} size="sm" onClick={() => setFilterType("in")}>รับเข้า</Button>
          <Button variant={filterType === "out" ? "default" : "outline"} size="sm" onClick={() => setFilterType("out")}>จ่ายออก</Button>
          <Button variant={filterType === "adjustment" ? "default" : "outline"} size="sm" onClick={() => setFilterType("adjustment")}>ปรับปรุง</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : movements.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการเคลื่อนไหว</div>
        ) : (
          <div className="border rounded-lg overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">วันที่</th>
                  <th className="text-left p-3">ประเภท</th>
                  <th className="text-left p-3">สินค้า</th>
                  <th className="text-right p-3">จำนวน</th>
                  <th className="text-right p-3">ต้นทุน/หน่วย</th>
                  <th className="text-right p-3">มูลค่ารวม</th>
                  <th className="text-left p-3">Lot / ผู้จำหน่าย</th>
                  <th className="text-right p-3">สต็อก</th>
                  <th className="text-left p-3">ผู้บันทึก</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((m) => (
                  <tr key={m.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 whitespace-nowrap text-xs">{formatDate(m.createdAt)}</td>
                    <td className="p-3">
                      <Badge variant="secondary" className={typeColors[m.type] || ""}>
                        {typeLabels[m.type] || m.type}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">{m.itemName}</p>
                      {m.itemSku && <p className="text-xs text-muted-foreground">{m.itemSku}</p>}
                    </td>
                    <td className="p-3 text-right font-semibold">
                      <span className={m.type === "in" ? "text-green-600" : m.type === "out" ? "text-red-600" : "text-blue-600"}>
                        {m.type === "in" ? "+" : m.type === "out" ? "-" : "±"}{formatNum(Math.abs(m.quantity))}
                      </span>
                      <span className="text-muted-foreground text-xs ml-1">{m.itemUnit}</span>
                    </td>
                    <td className="p-3 text-right">{m.unitCost > 0 ? formatPrice(m.unitCost) : "-"}</td>
                    <td className="p-3 text-right">{m.totalCost > 0 ? formatPrice(m.totalCost) : "-"}</td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {m.lotNumber && <span>Lot: {m.lotNumber}</span>}
                      {m.supplier && <span className="block">{m.supplier}</span>}
                      {m.reason && <span className="block">{m.reason}</span>}
                    </td>
                    <td className="p-3 text-right text-xs">
                      {formatNum(m.stockBefore)} → {formatNum(m.stockAfter)}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{m.createdBy || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {form.type === "in" ? "📥 รับสินค้าเข้า" : form.type === "out" ? "📤 จ่ายสินค้าออก" : "🔄 ปรับปรุงสต็อก"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>สินค้า *</Label>
              <Select value={form.itemId || "none"} onValueChange={(v) => setForm({ ...form, itemId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกสินค้า" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกสินค้า</SelectItem>
                  {items.map(i => (
                    <SelectItem key={i.id} value={i.id}>
                      {i.name} {i.sku ? `(${i.sku})` : ""} — สต็อก: {formatNum(i.currentStock)} {i.unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{form.type === "adjustment" ? "จำนวนที่ถูกต้อง" : "จำนวน"} *</Label>
              <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} placeholder="0" />
            </div>
            {form.type === "in" && (
              <>
                <div>
                  <Label>ต้นทุน/หน่วย</Label>
                  <Input type="number" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} placeholder="0.00" />
                </div>
                <div>
                  <Label>ผู้จำหน่าย</Label>
                  <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="ชื่อผู้จำหน่าย" />
                </div>
                <div>
                  <Label>Lot Number</Label>
                  <Input value={form.lotNumber} onChange={(e) => setForm({ ...form, lotNumber: e.target.value })} placeholder="หมายเลข Lot" />
                </div>
                <div>
                  <Label>วันหมดอายุ</Label>
                  <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                </div>
              </>
            )}
            {(form.type === "out" || form.type === "adjustment") && (
              <div>
                <Label>เหตุผล</Label>
                <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="เหตุผลในการจ่ายออก/ปรับปรุง" />
              </div>
            )}
            <div>
              <Label>หมายเหตุ</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}
              className={form.type === "in" ? "bg-green-600 hover:bg-green-700" : form.type === "out" ? "bg-red-600 hover:bg-red-700" : ""}>
              บันทึก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
