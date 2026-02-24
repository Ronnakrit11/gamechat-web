"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Crown, CreditCard, Package } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@/components/ui/tabs"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  spaMembershipApi, spaPackageApi,
  type SpaMembership, type SpaMemberPackage,
} from "@/lib/api"
import { useSpaBranch } from "@/contexts/spa-branch-context"

export default function SpaMembershipsPage() {
  const { selectedBranchId } = useSpaBranch()
  const [memberships, setMemberships] = React.useState<SpaMembership[]>([])
  const [packages, setPackages] = React.useState<SpaMemberPackage[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isMemberDialogOpen, setIsMemberDialogOpen] = React.useState(false)
  const [isPackageDialogOpen, setIsPackageDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingMembership, setEditingMembership] = React.useState<SpaMembership | null>(null)
  const [deletingMembership, setDeletingMembership] = React.useState<SpaMembership | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [search, setSearch] = React.useState("")

  const [memberForm, setMemberForm] = React.useState({
    name: "", tier: "normal", discountPercent: 0, description: "", isActive: true,
  })

  const [packageForm, setPackageForm] = React.useState({
    customerName: "", customerPhone: "", membershipId: "", packageName: "",
    packageType: "sessions", totalCredits: 0, totalSessions: 0, price: 0, expiresAt: "",
  })

  const fetchData = async () => {
    setIsLoading(true)
    const [mRes, pRes] = await Promise.all([
      spaMembershipApi.list(),
      spaPackageApi.list(),
    ])
    if (mRes.data) setMemberships(mRes.data)
    if (pRes.data) setPackages(pRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => { fetchData() }, [])

  // ---- Membership Handlers ----
  const openCreateMembership = () => {
    setEditingMembership(null)
    setMemberForm({ name: "", tier: "normal", discountPercent: 0, description: "", isActive: true })
    setIsMemberDialogOpen(true)
  }

  const openEditMembership = (m: SpaMembership) => {
    setEditingMembership(m)
    setMemberForm({ name: m.name, tier: m.tier, discountPercent: m.discountPercent, description: m.description, isActive: m.isActive })
    setIsMemberDialogOpen(true)
  }

  const handleSaveMembership = async () => {
    if (!memberForm.name) { toast.error("กรุณากรอกชื่อ"); return }
    setIsSaving(true)
    if (editingMembership) {
      const res = await spaMembershipApi.update(editingMembership.id, memberForm)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขสำเร็จ"); fetchData(); setIsMemberDialogOpen(false) }
    } else {
      const res = await spaMembershipApi.create(memberForm)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มระดับสมาชิกสำเร็จ"); fetchData(); setIsMemberDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDeleteMembership = async () => {
    if (!deletingMembership) return
    setIsSaving(true)
    const res = await spaMembershipApi.delete(deletingMembership.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบสำเร็จ"); fetchData(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  // ---- Package Handlers ----
  const openCreatePackage = () => {
    setPackageForm({ customerName: "", customerPhone: "", membershipId: "", packageName: "", packageType: "sessions", totalCredits: 0, totalSessions: 0, price: 0, expiresAt: "" })
    setIsPackageDialogOpen(true)
  }

  const handleSavePackage = async () => {
    if (!packageForm.packageName || !packageForm.customerName) { toast.error("กรุณากรอกข้อมูลให้ครบ"); return }
    setIsSaving(true)
    const payload: Record<string, unknown> = { ...packageForm }
    if (!packageForm.expiresAt) delete payload.expiresAt
    else payload.expiresAt = new Date(packageForm.expiresAt).toISOString()

    const res = await spaPackageApi.create(payload as Partial<SpaMemberPackage>)
    if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
    else { toast.success("เพิ่มแพ็คเกจสำเร็จ"); fetchData(); setIsPackageDialogOpen(false) }
    setIsSaving(false)
  }

  const tierLabel: Record<string, string> = { normal: "ปกติ", silver: "Silver", gold: "Gold", platinum: "Platinum" }

  const filteredPackages = packages.filter(p =>
    p.customerName.toLowerCase().includes(search.toLowerCase()) ||
    p.packageName.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>สมาชิก / แพ็คเกจ</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <Tabs defaultValue="packages">
          <TabsList>
            <TabsTrigger value="packages"><Package className="h-4 w-4 mr-1" />แพ็คเกจลูกค้า</TabsTrigger>
            <TabsTrigger value="tiers"><Crown className="h-4 w-4 mr-1" />ระดับสมาชิก</TabsTrigger>
          </TabsList>

          {/* Packages Tab */}
          <TabsContent value="packages" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input placeholder="ค้นหาลูกค้า / แพ็คเกจ..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
              </div>
              <Button onClick={openCreatePackage}><Plus className="h-4 w-4 mr-2" />เพิ่มแพ็คเกจ</Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {isLoading ? (
                <div className="col-span-full text-center py-8 text-muted-foreground">กำลังโหลด...</div>
              ) : filteredPackages.length === 0 ? (
                <div className="col-span-full text-center py-8 text-muted-foreground">
                  <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบแพ็คเกจ
                </div>
              ) : (
                filteredPackages.map((p) => (
                  <Card key={p.id}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">{p.customerName}</CardTitle>
                        <Badge variant={p.status === "active" ? "default" : "secondary"}>{p.status === "active" ? "ใช้งาน" : p.status}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{p.packageName}</p>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {p.packageType === "sessions" ? (
                        <div className="flex justify-between text-sm">
                          <span>ครั้งที่ใช้</span>
                          <span className="font-semibold">{p.usedSessions} / {p.totalSessions} ครั้ง (เหลือ {p.remainingSessions})</span>
                        </div>
                      ) : (
                        <div className="flex justify-between text-sm">
                          <span>เครดิต</span>
                          <span className="font-semibold">{p.usedCredits.toLocaleString()} / {p.totalCredits.toLocaleString()} (เหลือ {p.remainingCredits.toLocaleString()})</span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span>ราคา</span>
                        <span>{p.price.toLocaleString()} บาท</span>
                      </div>
                      {p.expiresAt && (
                        <div className="flex justify-between text-sm">
                          <span>หมดอายุ</span>
                          <span>{new Date(p.expiresAt).toLocaleDateString("th-TH")}</span>
                        </div>
                      )}
                      {p.membershipName && (
                        <div className="flex justify-between text-sm">
                          <span>ระดับ</span>
                          <Badge variant="outline">{p.membershipName}</Badge>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Membership Tiers Tab */}
          <TabsContent value="tiers" className="space-y-4 mt-4">
            <div className="flex items-center justify-end">
              <Button onClick={openCreateMembership}><Plus className="h-4 w-4 mr-2" />เพิ่มระดับสมาชิก</Button>
            </div>
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อ</TableHead>
                    <TableHead>ระดับ</TableHead>
                    <TableHead>ส่วนลด (%)</TableHead>
                    <TableHead>คำอธิบาย</TableHead>
                    <TableHead>สถานะ</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : memberships.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">ไม่พบข้อมูล</TableCell></TableRow>
                  ) : (
                    memberships.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell><Badge variant="outline">{tierLabel[m.tier] || m.tier}</Badge></TableCell>
                        <TableCell>{m.discountPercent}%</TableCell>
                        <TableCell className="max-w-[200px] truncate">{m.description || "-"}</TableCell>
                        <TableCell><Badge variant={m.isActive ? "default" : "secondary"}>{m.isActive ? "ใช้งาน" : "ปิด"}</Badge></TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditMembership(m)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setDeletingMembership(m); setIsDeleteDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Membership Dialog */}
      <Dialog open={isMemberDialogOpen} onOpenChange={setIsMemberDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>{editingMembership ? "แก้ไขระดับสมาชิก" : "เพิ่มระดับสมาชิก"}</DialogTitle>
            <DialogDescription>กำหนดระดับและส่วนลดสมาชิก</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อ *</Label>
              <Input value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} placeholder="เช่น Gold Member" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ระดับ</Label>
                <Select value={memberForm.tier} onValueChange={(v) => setMemberForm({ ...memberForm, tier: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">ปกติ</SelectItem>
                    <SelectItem value="silver">Silver</SelectItem>
                    <SelectItem value="gold">Gold</SelectItem>
                    <SelectItem value="platinum">Platinum</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ส่วนลด (%)</Label>
                <Input type="number" value={memberForm.discountPercent} onChange={(e) => setMemberForm({ ...memberForm, discountPercent: Number(e.target.value) })} min={0} max={100} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>คำอธิบาย</Label>
              <Textarea value={memberForm.description} onChange={(e) => setMemberForm({ ...memberForm, description: e.target.value })} rows={2} />
            </div>
            <div className="flex items-center justify-between">
              <Label>เปิดใช้งาน</Label>
              <Switch checked={memberForm.isActive} onCheckedChange={(c) => setMemberForm({ ...memberForm, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMemberDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveMembership} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingMembership ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Package Dialog */}
      <Dialog open={isPackageDialogOpen} onOpenChange={setIsPackageDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>เพิ่มแพ็คเกจใหม่</DialogTitle>
            <DialogDescription>สร้างแพ็คเกจให้ลูกค้า</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อลูกค้า *</Label>
                <Input value={packageForm.customerName} onChange={(e) => setPackageForm({ ...packageForm, customerName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>เบอร์โทร</Label>
                <Input value={packageForm.customerPhone} onChange={(e) => setPackageForm({ ...packageForm, customerPhone: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ชื่อแพ็คเกจ *</Label>
              <Input value={packageForm.packageName} onChange={(e) => setPackageForm({ ...packageForm, packageName: e.target.value })} placeholder="เช่น นวดไทย 10 ครั้ง" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ประเภท</Label>
                <Select value={packageForm.packageType} onValueChange={(v) => setPackageForm({ ...packageForm, packageType: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sessions">จำนวนครั้ง</SelectItem>
                    <SelectItem value="credits">เครดิต (บาท)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>ระดับสมาชิก</Label>
                <Select value={packageForm.membershipId} onValueChange={(v) => setPackageForm({ ...packageForm, membershipId: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือก (ถ้ามี)" /></SelectTrigger>
                  <SelectContent>
                    {memberships.filter(m => m.isActive).map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {packageForm.packageType === "sessions" ? (
                <div className="space-y-2">
                  <Label>จำนวนครั้ง</Label>
                  <Input type="number" value={packageForm.totalSessions} onChange={(e) => setPackageForm({ ...packageForm, totalSessions: Number(e.target.value) })} min={0} />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>เครดิต (บาท)</Label>
                  <Input type="number" value={packageForm.totalCredits} onChange={(e) => setPackageForm({ ...packageForm, totalCredits: Number(e.target.value) })} min={0} />
                </div>
              )}
              <div className="space-y-2">
                <Label>ราคา (บาท)</Label>
                <Input type="number" value={packageForm.price} onChange={(e) => setPackageForm({ ...packageForm, price: Number(e.target.value) })} min={0} />
              </div>
              <div className="space-y-2">
                <Label>หมดอายุ</Label>
                <Input type="date" value={packageForm.expiresAt} onChange={(e) => setPackageForm({ ...packageForm, expiresAt: e.target.value })} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPackageDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSavePackage} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "เพิ่มแพ็คเกจ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบระดับสมาชิก</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingMembership?.name}&quot; หรือไม่?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDeleteMembership} disabled={isSaving}>{isSaving ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
