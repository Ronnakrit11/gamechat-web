"use client"

import * as React from "react"
import { Plus, ClipboardCheck, Eye, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  stockCountApi, inventoryApi,
  type StockCount, type InventoryItem,
} from "@/lib/api"

const statusLabels: Record<string, string> = { draft: "ร่าง", in_progress: "กำลังนับ", completed: "เสร็จสิ้น", cancelled: "ยกเลิก" }
const statusColors: Record<string, string> = { draft: "secondary", in_progress: "default", completed: "default", cancelled: "destructive" }

export default function InvStockCountPage() {
  const [counts, setCounts] = React.useState<StockCount[]>([])
  const [items, setItems] = React.useState<InventoryItem[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showCreateDialog, setShowCreateDialog] = React.useState(false)
  const [showDetailDialog, setShowDetailDialog] = React.useState(false)
  const [selectedCount, setSelectedCount] = React.useState<StockCount | null>(null)
  const [filterStatus, setFilterStatus] = React.useState("all")

  const [createForm, setCreateForm] = React.useState({
    countDate: new Date().toISOString().split("T")[0],
    notes: "",
    countItems: [] as { itemId: string; itemName: string; unit: string; systemStock: number; actualStock: string }[],
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [countRes, itemRes] = await Promise.all([
      stockCountApi.list(filterStatus !== "all" ? filterStatus : undefined),
      inventoryApi.list(),
    ])
    if (countRes.data) setCounts(countRes.data)
    if (itemRes.data) setItems(itemRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterStatus])

  const handleCreate = () => {
    const countItems = items.map(i => ({
      itemId: i.id, itemName: i.name, unit: i.unit,
      systemStock: i.currentStock, actualStock: i.currentStock.toString(),
    }))
    setCreateForm({
      countDate: new Date().toISOString().split("T")[0],
      notes: "",
      countItems,
    })
    setShowCreateDialog(true)
  }

  const handleSave = async () => {
    const itemsToSend = createForm.countItems.map(ci => ({
      itemId: ci.itemId,
      systemStock: ci.systemStock,
      actualStock: parseFloat(ci.actualStock) || 0,
    }))
    const res = await stockCountApi.create({
      countDate: createForm.countDate,
      notes: createForm.notes,
      items: itemsToSend,
    })
    if (res.error) { toast.error("สร้างไม่สำเร็จ"); return }
    toast.success("สร้างรายการตรวจนับสำเร็จ")
    setShowCreateDialog(false)
    fetchData()
  }

  const handleViewDetail = async (id: string) => {
    const res = await stockCountApi.get(id)
    if (res.data) {
      setSelectedCount(res.data)
      setShowDetailDialog(true)
    }
  }

  const handleComplete = async (id: string) => {
    if (!confirm("ต้องการยืนยันผลตรวจนับ? ระบบจะปรับปรุงสต็อกตามจำนวนที่นับจริง")) return
    const res = await stockCountApi.complete(id)
    if (res.error) { toast.error("ยืนยันไม่สำเร็จ"); return }
    toast.success("ยืนยันผลตรวจนับสำเร็จ สต็อกถูกปรับปรุงแล้ว")
    setShowDetailDialog(false)
    fetchData()
  }

  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)
  const formatDate = (d: string) => { try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" }) } catch { return d } }

  const updateActualStock = (idx: number, value: string) => {
    const updated = [...createForm.countItems]
    updated[idx].actualStock = value
    setCreateForm({ ...createForm, countItems: updated })
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>ตรวจนับสต็อก</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ตรวจนับสต็อก</h1>
            <p className="text-muted-foreground">สร้างรายการตรวจนับและปรับปรุงสต็อก</p>
          </div>
          <Button onClick={handleCreate}><Plus className="h-4 w-4 mr-2" /> สร้างรายการตรวจนับ</Button>
        </div>

        <div className="flex gap-2">
          <Button variant={filterStatus === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("all")}>ทั้งหมด</Button>
          <Button variant={filterStatus === "draft" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("draft")}>ร่าง</Button>
          <Button variant={filterStatus === "completed" ? "default" : "outline"} size="sm" onClick={() => setFilterStatus("completed")}>เสร็จสิ้น</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : counts.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการตรวจนับ</div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-left p-3">เลขที่</th>
                  <th className="text-left p-3">วันที่</th>
                  <th className="text-left p-3">สถานะ</th>
                  <th className="text-left p-3">ผู้สร้าง</th>
                  <th className="text-left p-3">ผู้ยืนยัน</th>
                  <th className="text-left p-3">หมายเหตุ</th>
                  <th className="text-right p-3">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {counts.map((sc) => (
                  <tr key={sc.id} className="border-t hover:bg-muted/30">
                    <td className="p-3 font-mono text-xs">{sc.countNumber}</td>
                    <td className="p-3">{formatDate(sc.countDate)}</td>
                    <td className="p-3">
                      <Badge variant={statusColors[sc.status] as "default" | "secondary" | "destructive" || "secondary"}>
                        {statusLabels[sc.status] || sc.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-muted-foreground">{sc.createdBy || "-"}</td>
                    <td className="p-3 text-muted-foreground">{sc.completedBy || "-"}</td>
                    <td className="p-3 text-muted-foreground text-xs">{sc.notes || "-"}</td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleViewDetail(sc.id)}>
                          <Eye className="h-4 w-4 mr-1" /> ดู
                        </Button>
                        {(sc.status === "draft" || sc.status === "in_progress") && (
                          <Button variant="ghost" size="sm" className="text-green-600" onClick={() => handleComplete(sc.id)}>
                            <CheckCircle className="h-4 w-4 mr-1" /> ยืนยัน
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>สร้างรายการตรวจนับสต็อก</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>วันที่ตรวจนับ</Label>
                <Input type="date" value={createForm.countDate} onChange={(e) => setCreateForm({ ...createForm, countDate: e.target.value })} />
              </div>
              <div>
                <Label>หมายเหตุ</Label>
                <Input value={createForm.notes} onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })} placeholder="หมายเหตุ" />
              </div>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-2">สินค้า</th>
                    <th className="text-right p-2">สต็อกในระบบ</th>
                    <th className="text-right p-2">นับจริง</th>
                    <th className="text-right p-2">ผลต่าง</th>
                  </tr>
                </thead>
                <tbody>
                  {createForm.countItems.map((ci, idx) => {
                    const diff = (parseFloat(ci.actualStock) || 0) - ci.systemStock
                    return (
                      <tr key={ci.itemId} className="border-t">
                        <td className="p-2">
                          <p className="font-medium text-sm">{ci.itemName}</p>
                        </td>
                        <td className="p-2 text-right text-muted-foreground">{formatNum(ci.systemStock)} {ci.unit}</td>
                        <td className="p-2 text-right">
                          <Input type="number" value={ci.actualStock} onChange={(e) => updateActualStock(idx, e.target.value)}
                            className="w-24 text-right ml-auto" />
                        </td>
                        <td className={`p-2 text-right font-semibold ${diff > 0 ? "text-green-600" : diff < 0 ? "text-red-600" : ""}`}>
                          {diff !== 0 ? (diff > 0 ? "+" : "") + formatNum(diff) : "-"}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave}>สร้างรายการ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>รายละเอียดตรวจนับ {selectedCount?.countNumber}</DialogTitle>
          </DialogHeader>
          {selectedCount && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><span className="text-muted-foreground">วันที่:</span> {formatDate(selectedCount.countDate)}</div>
                <div><span className="text-muted-foreground">สถานะ:</span> <Badge variant={statusColors[selectedCount.status] as "default" | "secondary" | "destructive"}>{statusLabels[selectedCount.status]}</Badge></div>
                <div><span className="text-muted-foreground">ผู้สร้าง:</span> {selectedCount.createdBy || "-"}</div>
              </div>
              {selectedCount.notes && <p className="text-sm text-muted-foreground">หมายเหตุ: {selectedCount.notes}</p>}

              {selectedCount.items && selectedCount.items.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-left p-2">สินค้า</th>
                        <th className="text-right p-2">สต็อกในระบบ</th>
                        <th className="text-right p-2">นับจริง</th>
                        <th className="text-right p-2">ผลต่าง</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedCount.items.map((ci) => (
                        <tr key={ci.id} className={`border-t ${ci.difference !== 0 ? "bg-orange-50/50" : ""}`}>
                          <td className="p-2">
                            <p className="font-medium">{ci.itemName}</p>
                            {ci.itemSku && <p className="text-xs text-muted-foreground">{ci.itemSku}</p>}
                          </td>
                          <td className="p-2 text-right">{formatNum(ci.systemStock)} {ci.itemUnit}</td>
                          <td className="p-2 text-right font-semibold">{formatNum(ci.actualStock)} {ci.itemUnit}</td>
                          <td className={`p-2 text-right font-semibold ${ci.difference > 0 ? "text-green-600" : ci.difference < 0 ? "text-red-600" : ""}`}>
                            {ci.difference !== 0 ? (ci.difference > 0 ? "+" : "") + formatNum(ci.difference) : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {(selectedCount.status === "draft" || selectedCount.status === "in_progress") && (
                <Button className="w-full" onClick={() => handleComplete(selectedCount.id)}>
                  <CheckCircle className="h-4 w-4 mr-2" /> ยืนยันผลตรวจนับ (ปรับปรุงสต็อก)
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
