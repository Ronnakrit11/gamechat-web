"use client"

import * as React from "react"
import { Star, MessageSquare, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { spaReviewApi, therapistApi, type SpaReview, type Therapist } from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

function StarRating({ rating, onChange }: { rating: number; onChange?: (r: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-5 w-5 ${i <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} ${onChange ? "cursor-pointer" : ""}`}
          onClick={() => onChange?.(i)}
        />
      ))}
    </div>
  )
}

export default function SpaReviewsPage() {
  const { selectedBranchId } = useSpaBranch()
  const [reviews, setReviews] = React.useState<SpaReview[]>([])
  const [therapists, setTherapists] = React.useState<Therapist[]>([])
  const [stats, setStats] = React.useState({ averageRating: 0, totalReviews: 0 })
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    customerName: "", therapistId: "", rating: 5, comment: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [rRes, sRes, tRes] = await Promise.all([
      spaReviewApi.list(),
      spaReviewApi.stats(),
      therapistApi.list(selectedBranchId || undefined),
    ])
    if (rRes.data) setReviews(rRes.data)
    if (sRes.data) setStats(sRes.data)
    if (tRes.data) setTherapists(tRes.data.filter(t => t.isActive))
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  const handleCreate = async () => {
    if (!formData.customerName) { toast.error("กรุณากรอกชื่อลูกค้า"); return }
    setIsSaving(true)
    const res = await spaReviewApi.create(formData)
    if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
    else { toast.success("เพิ่มรีวิวสำเร็จ"); fetchData(); setIsDialogOpen(false) }
    setIsSaving(false)
  }

  const formatDate = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })

  // Distribution of ratings
  const ratingDist = [5, 4, 3, 2, 1].map((r) => ({
    rating: r,
    count: reviews.filter((rv) => rv.rating === r).length,
    pct: reviews.length > 0 ? (reviews.filter((rv) => rv.rating === r).length / reviews.length) * 100 : 0,
  }))

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>รีวิวสปา</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">รีวิวสปา</h1>
            <p className="text-muted-foreground">ความคิดเห็นและคะแนนจากลูกค้า</p>
          </div>
          <Button onClick={() => {
            setFormData({ customerName: "", therapistId: "", rating: 5, comment: "" })
            setIsDialogOpen(true)
          }}><Plus className="h-4 w-4 mr-2" />เพิ่มรีวิว</Button>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : (
          <>
            {/* Stats Row */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">คะแนนรวม</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center gap-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold">{stats.averageRating ? stats.averageRating.toFixed(1) : "0.0"}</div>
                    <StarRating rating={Math.round(stats.averageRating)} />
                    <p className="text-xs text-muted-foreground mt-1">{stats.totalReviews} รีวิว</p>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {ratingDist.map((d) => (
                      <div key={d.rating} className="flex items-center gap-2 text-xs">
                        <span className="w-3 text-right">{d.rating}</span>
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${d.pct}%` }} />
                        </div>
                        <span className="w-6 text-right text-muted-foreground">{d.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">สรุป</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">{stats.totalReviews}</div>
                    <p className="text-xs text-muted-foreground">รีวิวทั้งหมด</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600">{reviews.filter(r => r.rating >= 4).length}</div>
                    <p className="text-xs text-muted-foreground">4-5 ดาว</p>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-orange-600">{reviews.filter(r => r.rating <= 2).length}</div>
                    <p className="text-xs text-muted-foreground">1-2 ดาว</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Reviews List */}
            <div className="space-y-3">
              {reviews.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>ยังไม่มีรีวิว</p>
                </div>
              ) : (
                reviews.map((rv) => (
                  <Card key={rv.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm">{rv.customerName || "ลูกค้า"}</span>
                            {rv.therapistName && <Badge variant="outline" className="text-xs">{rv.therapistName}</Badge>}
                          </div>
                          <StarRating rating={rv.rating} />
                        </div>
                        <span className="text-xs text-muted-foreground">{formatDate(rv.createdAt)}</span>
                      </div>
                      {rv.comment && <p className="text-sm text-muted-foreground mt-2">{rv.comment}</p>}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </>
        )}
      </div>

      {/* Create Review Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>เพิ่มรีวิว</DialogTitle>
            <DialogDescription>บันทึกความคิดเห็นจากลูกค้า</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อลูกค้า *</Label>
              <Input value={formData.customerName} onChange={(e) => setFormData({ ...formData, customerName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>เทอราปิสต์</Label>
              <Select value={formData.therapistId} onValueChange={(v) => setFormData({ ...formData, therapistId: v })}>
                <SelectTrigger><SelectValue placeholder="เลือก (ถ้ามี)" /></SelectTrigger>
                <SelectContent>
                  {therapists.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>คะแนน</Label>
              <StarRating rating={formData.rating} onChange={(r) => setFormData({ ...formData, rating: r })} />
            </div>
            <div className="space-y-2">
              <Label>ความคิดเห็น</Label>
              <Textarea value={formData.comment} onChange={(e) => setFormData({ ...formData, comment: e.target.value })} rows={3} placeholder="ลูกค้าพูดว่า..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleCreate} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "เพิ่มรีวิว"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
