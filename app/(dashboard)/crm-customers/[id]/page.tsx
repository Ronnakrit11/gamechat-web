"use client"

import * as React from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Phone, Mail, MapPin, Star, Tag, Plus, Gift, TrendingUp, Calendar, User } from "lucide-react"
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
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbLink, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  crmCustomerApi, crmActivityApi, loyaltyApi,
  type CrmCustomer, type CrmActivity, type LoyaltyTransaction,
} from "@/lib/api"

const tierLabels: Record<string, string> = { normal: "ทั่วไป", silver: "Silver", gold: "Gold", platinum: "Platinum", vip: "VIP" }
const tierColors: Record<string, string> = { normal: "bg-gray-100 text-gray-700", silver: "bg-slate-200 text-slate-700", gold: "bg-yellow-100 text-yellow-700", platinum: "bg-purple-100 text-purple-700", vip: "bg-red-100 text-red-700" }
const actTypeLabels: Record<string, string> = { note: "โน้ต", appointment: "นัดหมาย", treatment: "การรักษา", spa: "สปา", purchase: "ซื้อสินค้า", payment: "ชำระเงิน", call: "โทร", visit: "เข้าใช้บริการ" }

export default function CustomerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [customer, setCustomer] = React.useState<CrmCustomer | null>(null)
  const [activities, setActivities] = React.useState<CrmActivity[]>([])
  const [loyaltyTxs, setLoyaltyTxs] = React.useState<LoyaltyTransaction[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [showActivityDialog, setShowActivityDialog] = React.useState(false)
  const [showPointDialog, setShowPointDialog] = React.useState(false)
  const [showTagDialog, setShowTagDialog] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<"activities" | "loyalty">("activities")

  const [actForm, setActForm] = React.useState({ type: "note", title: "", description: "", amount: "" })
  const [pointForm, setPointForm] = React.useState({ action: "earn", points: "", description: "" })
  const [tagInput, setTagInput] = React.useState("")

  const fetchData = async () => {
    setIsLoading(true)
    const [custRes, actRes, loyRes] = await Promise.all([
      crmCustomerApi.get(id),
      crmActivityApi.list({ customerId: id }),
      loyaltyApi.list({ customerId: id }),
    ])
    if (custRes.data) setCustomer(custRes.data)
    if (actRes.data) setActivities(actRes.data)
    if (loyRes.data) setLoyaltyTxs(loyRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [id])

  const handleAddActivity = async () => {
    if (!actForm.title) { toast.error("กรุณากรอกหัวข้อ"); return }
    const res = await crmActivityApi.create({
      customerId: id, type: actForm.type, title: actForm.title,
      description: actForm.description, amount: parseFloat(actForm.amount) || 0,
    })
    if (res.error) { toast.error("บันทึกไม่สำเร็จ"); return }
    toast.success("บันทึกกิจกรรมสำเร็จ")
    setShowActivityDialog(false)
    setActForm({ type: "note", title: "", description: "", amount: "" })
    fetchData()
  }

  const handlePointAction = async () => {
    const pts = parseInt(pointForm.points)
    if (!pts || pts <= 0) { toast.error("กรุณากรอกจำนวนแต้ม"); return }
    let res
    if (pointForm.action === "earn") {
      res = await loyaltyApi.earn({ customerId: id, points: pts, description: pointForm.description })
    } else if (pointForm.action === "redeem") {
      res = await loyaltyApi.redeem({ customerId: id, points: pts, description: pointForm.description })
    } else {
      res = await loyaltyApi.adjust({ customerId: id, points: pts, description: pointForm.description })
    }
    if (res.error) { toast.error("ดำเนินการไม่สำเร็จ: " + res.error); return }
    toast.success("ดำเนินการสำเร็จ")
    setShowPointDialog(false)
    setPointForm({ action: "earn", points: "", description: "" })
    fetchData()
  }

  const handleAddTag = async () => {
    if (!tagInput.trim()) return
    const res = await crmCustomerApi.addTag(id, tagInput.trim())
    if (res.error) { toast.error("เพิ่มแท็กไม่สำเร็จ"); return }
    toast.success("เพิ่มแท็กสำเร็จ")
    setTagInput("")
    setShowTagDialog(false)
    fetchData()
  }

  const handleRemoveTag = async (tag: string) => {
    const res = await crmCustomerApi.removeTag(id, tag)
    if (!res.error) fetchData()
  }

  const formatPrice = (p: number) => new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(p)
  const formatNum = (n: number) => new Intl.NumberFormat("th-TH").format(n)
  const formatDate = (d: string | null) => {
    if (!d) return "-"
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric" }) } catch { return d }
  }
  const formatDateTime = (d: string) => {
    try { return new Date(d).toLocaleDateString("th-TH", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) } catch { return d }
  }

  if (isLoading) return <div className="p-12 text-center text-muted-foreground">กำลังโหลด...</div>
  if (!customer) return <div className="p-12 text-center text-muted-foreground">ไม่พบข้อมูลลูกค้า</div>

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="/crm-customers">ลูกค้า CRM</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{customer.firstName} {customer.lastName}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <Button variant="ghost" size="sm" onClick={() => router.push("/crm-customers")}>
          <ArrowLeft className="h-4 w-4 mr-1" /> กลับ
        </Button>

        {/* Customer Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
              {customer.firstName.charAt(0)}
            </div>
            <div>
              <h1 className="text-2xl font-bold">{customer.firstName} {customer.lastName}</h1>
              <p className="text-muted-foreground">{customer.code} · {customer.source}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge className={tierColors[customer.loyaltyTier] || tierColors.normal}>
                  <Star className="h-3 w-3 mr-1" /> {tierLabels[customer.loyaltyTier] || customer.loyaltyTier}
                </Badge>
                {customer.segmentName && <Badge variant="secondary">{customer.segmentName}</Badge>}
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowTagDialog(true)}>
              <Tag className="h-4 w-4 mr-1" /> แท็ก
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setPointForm({ action: "earn", points: "", description: "" }); setShowPointDialog(true) }}>
              <Gift className="h-4 w-4 mr-1" /> แต้ม
            </Button>
            <Button size="sm" onClick={() => { setActForm({ type: "note", title: "", description: "", amount: "" }); setShowActivityDialog(true) }}>
              <Plus className="h-4 w-4 mr-1" /> กิจกรรม
            </Button>
          </div>
        </div>

        {/* Tags */}
        {customer.tags && customer.tags.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {customer.tags.map(t => (
              <Badge key={t} variant="outline" className="cursor-pointer" onClick={() => handleRemoveTag(t)}>
                {t} ×
              </Badge>
            ))}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">แต้มสะสม</p>
              <p className="text-2xl font-bold text-primary">{formatNum(customer.loyaltyPoints)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">ยอดใช้จ่าย</p>
              <p className="text-xl font-bold">{formatPrice(customer.totalSpent)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">CLV</p>
              <p className="text-xl font-bold text-green-600">{formatPrice(customer.lifetimeValue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">เฉลี่ย/ครั้ง</p>
              <p className="text-xl font-bold">{formatPrice(customer.avgOrderValue)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-xs text-muted-foreground">เข้าใช้บริการ</p>
              <p className="text-2xl font-bold">{customer.totalVisits} <span className="text-sm font-normal">ครั้ง</span></p>
            </CardContent>
          </Card>
        </div>

        {/* Contact Info */}
        <Card>
          <CardHeader><CardTitle className="text-sm">ข้อมูลติดต่อ</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              {customer.phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" /> {customer.phone}</div>}
              {customer.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" /> {customer.email}</div>}
              {customer.lineId && <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /> LINE: {customer.lineId}</div>}
              {customer.dateOfBirth && <div className="flex items-center gap-2"><Calendar className="h-4 w-4 text-muted-foreground" /> {formatDate(customer.dateOfBirth)}</div>}
              {customer.address && <div className="flex items-center gap-2 col-span-2"><MapPin className="h-4 w-4 text-muted-foreground" /> {customer.address}</div>}
              <div>เข้าใช้ล่าสุด: {formatDate(customer.lastVisitAt)}</div>
              <div>ลูกค้าตั้งแต่: {formatDate(customer.firstVisitAt)}</div>
            </div>
            {customer.notes && <p className="mt-3 text-sm text-muted-foreground border-t pt-3">📝 {customer.notes}</p>}
          </CardContent>
        </Card>

        {/* Tabs */}
        <div className="flex gap-2 border-b pb-2">
          <Button variant={activeTab === "activities" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("activities")}>กิจกรรม ({activities.length})</Button>
          <Button variant={activeTab === "loyalty" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("loyalty")}>แต้มสะสม ({loyaltyTxs.length})</Button>
        </div>

        {activeTab === "activities" && (
          <div className="space-y-3">
            {activities.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">ยังไม่มีกิจกรรม</p>
            ) : activities.map(a => (
              <div key={a.id} className="flex items-start gap-3 p-3 border rounded-lg">
                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                  {a.type.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{actTypeLabels[a.type] || a.type}</Badge>
                    <span className="font-medium text-sm">{a.title}</span>
                  </div>
                  {a.description && <p className="text-xs text-muted-foreground mt-1">{a.description}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{formatDateTime(a.createdAt)} {a.createdBy ? `· ${a.createdBy}` : ""}</p>
                </div>
                {a.amount > 0 && <span className="font-semibold text-sm">{formatPrice(a.amount)}</span>}
              </div>
            ))}
          </div>
        )}

        {activeTab === "loyalty" && (
          <div className="space-y-2">
            {loyaltyTxs.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">ยังไม่มีรายการแต้ม</p>
            ) : loyaltyTxs.map(tx => (
              <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <Badge variant={tx.type === "earn" ? "default" : tx.type === "redeem" ? "destructive" : "secondary"} className="text-xs">
                    {tx.type === "earn" ? "สะสม" : tx.type === "redeem" ? "แลก" : "ปรับ"}
                  </Badge>
                  <span className="ml-2 text-sm">{tx.description || "-"}</span>
                  <p className="text-xs text-muted-foreground mt-1">{formatDateTime(tx.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${tx.points > 0 ? "text-green-600" : "text-red-600"}`}>
                    {tx.points > 0 ? "+" : ""}{formatNum(tx.points)} แต้ม
                  </p>
                  <p className="text-xs text-muted-foreground">คงเหลือ: {formatNum(tx.balanceAfter)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Dialog */}
      <Dialog open={showActivityDialog} onOpenChange={setShowActivityDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>บันทึกกิจกรรม</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>ประเภท</Label>
              <Select value={actForm.type} onValueChange={(v) => setActForm({ ...actForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(actTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>หัวข้อ *</Label><Input value={actForm.title} onChange={(e) => setActForm({ ...actForm, title: e.target.value })} /></div>
            <div><Label>รายละเอียด</Label><Textarea value={actForm.description} onChange={(e) => setActForm({ ...actForm, description: e.target.value })} rows={2} /></div>
            <div><Label>มูลค่า (บาท)</Label><Input type="number" value={actForm.amount} onChange={(e) => setActForm({ ...actForm, amount: e.target.value })} placeholder="0" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowActivityDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddActivity}>บันทึก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Point Dialog */}
      <Dialog open={showPointDialog} onOpenChange={setShowPointDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>จัดการแต้มสะสม</DialogTitle></DialogHeader>
          <div className="space-y-4">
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
            <p className="text-sm text-muted-foreground">แต้มปัจจุบัน: <strong>{formatNum(customer.loyaltyPoints)}</strong></p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPointDialog(false)}>ยกเลิก</Button>
            <Button onClick={handlePointAction}>ดำเนินการ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Tag Dialog */}
      <Dialog open={showTagDialog} onOpenChange={setShowTagDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>เพิ่มแท็ก</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>แท็ก</Label><Input value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="ชื่อแท็ก" onKeyDown={(e) => e.key === "Enter" && handleAddTag()} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowTagDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddTag}>เพิ่ม</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
