"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Gift, Star, Crown, Users, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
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
  loyaltyTierApi, loyaltyApi, crmCustomerApi,
  type LoyaltyTier, type LoyaltyTransaction, type CrmCustomer,
} from "@/lib/api"

const txTypeLabels: Record<string, string> = { earn: "สะสม", redeem: "แลก", adjust: "ปรับ", expire: "หมดอายุ" }
const txTypeColors: Record<string, string> = { earn: "bg-green-100 text-green-700", redeem: "bg-red-100 text-red-700", adjust: "bg-blue-100 text-blue-700", expire: "bg-gray-100 text-gray-700" }

export default function CrmLoyaltyPage() {
  const [tiers, setTiers] = React.useState<LoyaltyTier[]>([])
  const [transactions, setTransactions] = React.useState<LoyaltyTransaction[]>([])
  const [customers, setCustomers] = React.useState<CrmCustomer[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showTierDialog, setShowTierDialog] = React.useState(false)
  const [showPointDialog, setShowPointDialog] = React.useState(false)
  const [editingTier, setEditingTier] = React.useState<LoyaltyTier | null>(null)
  const [activeTab, setActiveTab] = React.useState<"tiers" | "transactions">("tiers")
  const [filterType, setFilterType] = React.useState("all")

  const [tierForm, setTierForm] = React.useState({
    name: "", minPoints: "", discountPercent: "", pointsMultiplier: "1", color: "#6366f1", benefits: "", sortOrder: "0",
  })
  const [pointForm, setPointForm] = React.useState({
    customerId: "", action: "earn", points: "", description: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [tierRes, txRes, custRes] = await Promise.all([
      loyaltyTierApi.list(),
      loyaltyApi.list({ type: filterType !== "all" ? filterType : undefined }),
      crmCustomerApi.list(),
    ])
    if (tierRes.data) setTiers(tierRes.data)
    if (txRes.data) setTransactions(txRes.data)
    if (custRes.data) setCustomers(custRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [filterType])

  // Tier CRUD
  const handleCreateTier = () => {
    setEditingTier(null)
    setTierForm({ name: "", minPoints: "", discountPercent: "", pointsMultiplier: "1", color: "#6366f1", benefits: "", sortOrder: "0" })
    setShowTierDialog(true)
  }

  const handleEditTier = (t: LoyaltyTier) => {
    setEditingTier(t)
    setTierForm({
      name: t.name, minPoints: t.minPoints.toString(), discountPercent: t.discountPercent.toString(),
      pointsMultiplier: t.pointsMultiplier.toString(), color: t.color, benefits: t.benefits, sortOrder: t.sortOrder.toString(),
    })
    setShowTierDialog(true)
  }

  const handleSaveTier = async () => {
    if (!tierForm.name) { toast.error("กรุณากรอกชื่อระดับ"); return }
    const data = {
      name: tierForm.name, minPoints: parseInt(tierForm.minPoints) || 0,
      discountPercent: parseFloat(tierForm.discountPercent) || 0,
      pointsMultiplier: parseFloat(tierForm.pointsMultiplier) || 1,
      color: tierForm.color, benefits: tierForm.benefits, sortOrder: parseInt(tierForm.sortOrder) || 0,
    }
    if (editingTier) {
      const res = await loyaltyTierApi.update(editingTier.id, data)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ"); return }
      toast.success("แก้ไขระดับสำเร็จ")
    } else {
      const res = await loyaltyTierApi.create(data)
      if (res.error) { toast.error("สร้างไม่สำเร็จ"); return }
      toast.success("สร้างระดับสำเร็จ")
    }
    setShowTierDialog(false); fetchData()
  }

  const handleDeleteTier = async (id: string) => {
    if (!confirm("ต้องการลบระดับนี้?")) return
    await loyaltyTierApi.delete(id)
    toast.success("ลบสำเร็จ"); fetchData()
  }

  // Point actions
  const handlePointAction = async () => {
    if (!pointForm.customerId || pointForm.customerId === "none") { toast.error("กรุณาเลือกลูกค้า"); return }
    const pts = parseInt(pointForm.points)
    if (!pts || pts <= 0) { toast.error("กรุณากรอกจำนวนแต้ม"); return }
    let res
    if (pointForm.action === "earn") {
      res = await loyaltyApi.earn({ customerId: pointForm.customerId, points: pts, description: pointForm.description })
    } else if (pointForm.action === "redeem") {
      res = await loyaltyApi.redeem({ customerId: pointForm.customerId, points: pts, description: pointForm.description })
    } else {
      res = await loyaltyApi.adjust({ customerId: pointForm.customerId, points: pts, description: pointForm.description })
    }
    if (res.error) { toast.error("ดำเนินการไม่สำเร็จ: " + res.error); return }
    toast.success("ดำเนินการสำเร็จ")
    setShowPointDialog(false)
    setPointForm({ customerId: "", action: "earn", points: "", description: "" })
    fetchData()
  }

  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)
  const formatDateTime = (d: string) => {
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d }
  }

  const totalMembers = tiers.reduce((s, t) => s + (t.memberCount || 0), 0)

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>Loyalty & แต้มสะสม</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Loyalty & แต้มสะสม</h1>
            <p className="text-muted-foreground">จัดการระดับสมาชิกและแต้มสะสม</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setPointForm({ customerId: "", action: "earn", points: "", description: "" }); setShowPointDialog(true) }}>
              <Gift className="h-4 w-4 mr-2" /> ให้/แลกแต้ม
            </Button>
            <Button onClick={handleCreateTier}><Plus className="h-4 w-4 mr-2" /> เพิ่มระดับ</Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b pb-2">
          <Button variant={activeTab === "tiers" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("tiers")}>
            <Crown className="h-4 w-4 mr-1" /> ระดับสมาชิก ({tiers.length})
          </Button>
          <Button variant={activeTab === "transactions" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("transactions")}>
            <TrendingUp className="h-4 w-4 mr-1" /> รายการแต้ม ({transactions.length})
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : activeTab === "tiers" ? (
          <div className="space-y-4">
            {tiers.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">ยังไม่มีระดับสมาชิก กดปุ่ม &quot;เพิ่มระดับ&quot; เพื่อเริ่มต้น</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tiers.map((t) => (
                  <Card key={t.id} className="relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: t.color }} />
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="flex items-center gap-2">
                          <Star className="h-5 w-5" style={{ color: t.color }} />
                          {t.name}
                        </CardTitle>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEditTier(t)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDeleteTier(t.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                        </div>
                      </div>
                      <CardDescription>ขั้นต่ำ {formatNum(t.minPoints)} แต้ม</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">สมาชิก</span>
                        <span className="font-semibold flex items-center gap-1"><Users className="h-4 w-4" /> {t.memberCount || 0} คน</span>
                      </div>
                      {t.discountPercent > 0 && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">ส่วนลด</span>
                          <span className="font-semibold text-green-600">{t.discountPercent}%</span>
                        </div>
                      )}
                      {t.pointsMultiplier > 1 && (
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">ตัวคูณแต้ม</span>
                          <span className="font-semibold text-primary">×{t.pointsMultiplier}</span>
                        </div>
                      )}
                      {t.benefits && <p className="text-xs text-muted-foreground border-t pt-2 mt-2">{t.benefits}</p>}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button variant={filterType === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterType("all")}>ทั้งหมด</Button>
              <Button variant={filterType === "earn" ? "default" : "outline"} size="sm" onClick={() => setFilterType("earn")}>สะสม</Button>
              <Button variant={filterType === "redeem" ? "default" : "outline"} size="sm" onClick={() => setFilterType("redeem")}>แลก</Button>
              <Button variant={filterType === "adjust" ? "default" : "outline"} size="sm" onClick={() => setFilterType("adjust")}>ปรับ</Button>
            </div>

            {transactions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">ยังไม่มีรายการแต้ม</div>
            ) : (
              <div className="border rounded-lg overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left p-3">วันที่</th>
                      <th className="text-left p-3">ลูกค้า</th>
                      <th className="text-left p-3">ประเภท</th>
                      <th className="text-right p-3">แต้ม</th>
                      <th className="text-right p-3">คงเหลือ</th>
                      <th className="text-left p-3">รายละเอียด</th>
                      <th className="text-left p-3">ผู้ดำเนินการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx) => (
                      <tr key={tx.id} className="border-t hover:bg-muted/30">
                        <td className="p-3 text-xs whitespace-nowrap">{formatDateTime(tx.createdAt)}</td>
                        <td className="p-3 font-medium">{tx.customerName || "-"}</td>
                        <td className="p-3">
                          <Badge className={txTypeColors[tx.type] || ""}>{txTypeLabels[tx.type] || tx.type}</Badge>
                        </td>
                        <td className={`p-3 text-right font-bold ${tx.points > 0 ? "text-green-600" : "text-red-600"}`}>
                          {tx.points > 0 ? "+" : ""}{formatNum(tx.points)}
                        </td>
                        <td className="p-3 text-right">{formatNum(tx.balanceAfter)}</td>
                        <td className="p-3 text-muted-foreground text-xs">{tx.description || "-"}</td>
                        <td className="p-3 text-muted-foreground text-xs">{tx.createdBy || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tier Dialog */}
      <Dialog open={showTierDialog} onOpenChange={setShowTierDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingTier ? "แก้ไขระดับ" : "เพิ่มระดับสมาชิก"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label>ชื่อระดับ *</Label>
                <Input value={tierForm.name} onChange={(e) => setTierForm({ ...tierForm, name: e.target.value })} placeholder="เช่น Silver, Gold, VIP" />
              </div>
              <div>
                <Label>แต้มขั้นต่ำ</Label>
                <Input type="number" value={tierForm.minPoints} onChange={(e) => setTierForm({ ...tierForm, minPoints: e.target.value })} placeholder="0" />
              </div>
              <div>
                <Label>ส่วนลด (%)</Label>
                <Input type="number" value={tierForm.discountPercent} onChange={(e) => setTierForm({ ...tierForm, discountPercent: e.target.value })} placeholder="0" />
              </div>
              <div>
                <Label>ตัวคูณแต้ม</Label>
                <Input type="number" value={tierForm.pointsMultiplier} onChange={(e) => setTierForm({ ...tierForm, pointsMultiplier: e.target.value })} placeholder="1.0" />
              </div>
              <div>
                <Label>สี</Label>
                <Input type="color" value={tierForm.color} onChange={(e) => setTierForm({ ...tierForm, color: e.target.value })} />
              </div>
              <div>
                <Label>ลำดับ</Label>
                <Input type="number" value={tierForm.sortOrder} onChange={(e) => setTierForm({ ...tierForm, sortOrder: e.target.value })} placeholder="0" />
              </div>
              <div className="col-span-2">
                <Label>สิทธิประโยชน์</Label>
                <Textarea value={tierForm.benefits} onChange={(e) => setTierForm({ ...tierForm, benefits: e.target.value })} rows={2} placeholder="รายละเอียดสิทธิประโยชน์" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTierDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveTier}>{editingTier ? "บันทึก" : "สร้างระดับ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Point Dialog */}
      <Dialog open={showPointDialog} onOpenChange={setShowPointDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>ให้/แลกแต้มสะสม</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ลูกค้า *</Label>
              <Select value={pointForm.customerId || "none"} onValueChange={(v) => setPointForm({ ...pointForm, customerId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือกลูกค้า" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">เลือกลูกค้า</SelectItem>
                  {customers.map(c => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.firstName} {c.lastName} ({c.code}) — {formatNum(c.loyaltyPoints)} แต้ม
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>การดำเนินการ</Label>
              <Select value={pointForm.action} onValueChange={(v) => setPointForm({ ...pointForm, action: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="earn">เพิ่มแต้ม (Earn)</SelectItem>
                  <SelectItem value="redeem">แลกแต้ม (Redeem)</SelectItem>
                  <SelectItem value="adjust">ปรับแต้ม (Adjust)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>จำนวนแต้ม *</Label><Input type="number" value={pointForm.points} onChange={(e) => setPointForm({ ...pointForm, points: e.target.value })} placeholder="0" /></div>
            <div><Label>หมายเหตุ</Label><Input value={pointForm.description} onChange={(e) => setPointForm({ ...pointForm, description: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPointDialog(false)}>ยกเลิก</Button>
            <Button onClick={handlePointAction}>ดำเนินการ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
