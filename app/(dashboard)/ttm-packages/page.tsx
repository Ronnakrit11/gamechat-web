"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Package, Receipt, History, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  ttmPackageApi, ttmPackagePurchaseApi, ttmPackageUsageLogApi,
  ttmTreatmentTypeApi, patientApi, doctorApi,
  type TTMPackage, type TTMPackageItem, type TTMPackagePurchase, type TTMPackageUsageLog,
  type TTMTreatmentType, type Patient, type Doctor,
} from "@/lib/api"

interface PackageItemRow {
  treatmentTypeId: string
  sessions: number
  sortOrder: number
}

export default function TTMPackagesPage() {
  const [packages, setPackages] = React.useState<TTMPackage[]>([])
  const [purchases, setPurchases] = React.useState<TTMPackagePurchase[]>([])
  const [usageLogs, setUsageLogs] = React.useState<TTMPackageUsageLog[]>([])
  const [treatmentTypes, setTreatmentTypes] = React.useState<TTMTreatmentType[]>([])
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [doctors, setDoctors] = React.useState<Doctor[]>([])
  const [isLoadingPackages, setIsLoadingPackages] = React.useState(true)
  const [isLoadingPurchases, setIsLoadingPurchases] = React.useState(true)
  const [isLoadingLogs, setIsLoadingLogs] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  // Package dialog state
  const [isPackageDialogOpen, setIsPackageDialogOpen] = React.useState(false)
  const [editingPackage, setEditingPackage] = React.useState<TTMPackage | null>(null)
  const [deletingPackage, setDeletingPackage] = React.useState<TTMPackage | null>(null)
  const [isDeletePackageDialogOpen, setIsDeletePackageDialogOpen] = React.useState(false)
  const [packageForm, setPackageForm] = React.useState({
    name: "", description: "", originalPrice: 0, sellingPrice: 0,
    totalSessions: 0, validityDays: 365, isActive: true,
  })
  const [packageItems, setPackageItems] = React.useState<PackageItemRow[]>([])

  // Purchase dialog state
  const [isPurchaseDialogOpen, setIsPurchaseDialogOpen] = React.useState(false)
  const [purchaseForm, setPurchaseForm] = React.useState({
    packageId: "", patientId: "", pricePaid: 0, notes: "",
  })

  // Use session dialog state
  const [useSessionPurchase, setUseSessionPurchase] = React.useState<TTMPackagePurchase | null>(null)
  const [isUseSessionDialogOpen, setIsUseSessionDialogOpen] = React.useState(false)
  const [useSessionForm, setUseSessionForm] = React.useState({ therapistId: "", notes: "" })

  // Usage logs filter
  const [logFilterPurchaseId, setLogFilterPurchaseId] = React.useState("")

  const fetchPackages = async () => {
    setIsLoadingPackages(true)
    const res = await ttmPackageApi.list()
    if (res.data) setPackages(res.data)
    setIsLoadingPackages(false)
  }

  const fetchPurchases = async () => {
    setIsLoadingPurchases(true)
    const res = await ttmPackagePurchaseApi.list()
    if (res.data) setPurchases(res.data)
    setIsLoadingPurchases(false)
  }

  const fetchUsageLogs = async (purchaseId?: string) => {
    setIsLoadingLogs(true)
    const res = await ttmPackageUsageLogApi.list(purchaseId || undefined)
    if (res.data) setUsageLogs(res.data)
    setIsLoadingLogs(false)
  }

  const fetchAll = async () => {
    const [pkgRes, ttRes, patRes, docRes] = await Promise.all([
      ttmPackageApi.list(),
      ttmTreatmentTypeApi.list(),
      patientApi.list(),
      doctorApi.list(),
    ])
    if (pkgRes.data) setPackages(pkgRes.data)
    if (ttRes.data) setTreatmentTypes(ttRes.data)
    if (patRes.data) setPatients(patRes.data)
    if (docRes.data) setDoctors(docRes.data)
    setIsLoadingPackages(false)
  }

  React.useEffect(() => {
    fetchAll()
    fetchPurchases()
    fetchUsageLogs()
  }, [])

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" }).format(price || 0)

  const formatDate = (d?: string | null) => {
    if (!d) return "-"
    return new Date(d).toLocaleDateString("th-TH", { year: "numeric", month: "short", day: "numeric" })
  }

  const patientName = (p?: Patient) => (p ? `${p.firstName} ${p.lastName}` : "")

  // ---------- Package CRUD ----------
  const openCreatePackageDialog = () => {
    setEditingPackage(null)
    setPackageForm({
      name: "", description: "", originalPrice: 0, sellingPrice: 0,
      totalSessions: 0, validityDays: 365, isActive: true,
    })
    setPackageItems([])
    setIsPackageDialogOpen(true)
  }

  const openEditPackageDialog = (p: TTMPackage) => {
    setEditingPackage(p)
    setPackageForm({
      name: p.name, description: p.description, originalPrice: p.originalPrice,
      sellingPrice: p.sellingPrice, totalSessions: p.totalSessions,
      validityDays: p.validityDays, isActive: p.isActive,
    })
    setPackageItems(
      (p.items || []).map((it) => ({
        treatmentTypeId: it.treatmentTypeId,
        sessions: it.sessions,
        sortOrder: it.sortOrder,
      }))
    )
    setIsPackageDialogOpen(true)
  }

  const addPackageItem = () => {
    setPackageItems([...packageItems, { treatmentTypeId: "", sessions: 1, sortOrder: packageItems.length }])
  }

  const updatePackageItem = (index: number, field: keyof PackageItemRow, value: string | number) => {
    const updated = [...packageItems]
    updated[index] = { ...updated[index], [field]: value }
    setPackageItems(updated)
  }

  const removePackageItem = (index: number) => {
    setPackageItems(packageItems.filter((_, i) => i !== index))
  }

  const handleSavePackage = async () => {
    if (!packageForm.name) { toast.error("กรุณากรอกชื่อแพ็กเกจ"); return }
    const items = packageItems
      .filter((it) => it.treatmentTypeId)
      .map((it, i) => ({ treatmentTypeId: it.treatmentTypeId, sessions: it.sessions, sortOrder: i }))
    const payload = { ...packageForm, items }
    setIsSaving(true)
    if (editingPackage) {
      const res = await ttmPackageApi.update(editingPackage.id, payload)
      if (res.error) toast.error("แก้ไขไม่สำเร็จ: " + res.error)
      else { toast.success("แก้ไขแพ็กเกจสำเร็จ"); fetchPackages(); setIsPackageDialogOpen(false) }
    } else {
      const res = await ttmPackageApi.create(payload)
      if (res.error) toast.error("เพิ่มไม่สำเร็จ: " + res.error)
      else { toast.success("เพิ่มแพ็กเกจสำเร็จ"); fetchPackages(); setIsPackageDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDeletePackage = async () => {
    if (!deletingPackage) return
    setIsSaving(true)
    const res = await ttmPackageApi.delete(deletingPackage.id)
    if (res.error) toast.error("ลบไม่สำเร็จ: " + res.error)
    else { toast.success("ลบแพ็กเกจสำเร็จ"); fetchPackages(); setIsDeletePackageDialogOpen(false) }
    setIsSaving(false)
  }

  // ---------- Purchase ----------
  const openPurchaseDialog = () => {
    setPurchaseForm({ packageId: "", patientId: "", pricePaid: 0, notes: "" })
    setIsPurchaseDialogOpen(true)
  }

  const handlePurchaseFormChange = (field: keyof typeof purchaseForm, value: string | number) => {
    setPurchaseForm((prev) => {
      const next = { ...prev, [field]: value }
      if (field === "packageId") {
        const pkg = packages.find((p) => p.id === value)
        if (pkg) next.pricePaid = pkg.sellingPrice
      }
      return next
    })
  }

  const handleSavePurchase = async () => {
    if (!purchaseForm.packageId) { toast.error("กรุณาเลือกแพ็กเกจ"); return }
    if (!purchaseForm.patientId) { toast.error("กรุณาเลือกคนไข้"); return }
    setIsSaving(true)
    const res = await ttmPackagePurchaseApi.create({
      packageId: purchaseForm.packageId,
      patientId: purchaseForm.patientId,
      pricePaid: purchaseForm.pricePaid,
      notes: purchaseForm.notes,
    })
    if (res.error) toast.error("ขายแพ็กเกจไม่สำเร็จ: " + res.error)
    else { toast.success("ขายแพ็กเกจสำเร็จ"); fetchPurchases(); setIsPurchaseDialogOpen(false) }
    setIsSaving(false)
  }

  // ---------- Use Session ----------
  const openUseSessionDialog = (p: TTMPackagePurchase) => {
    setUseSessionPurchase(p)
    setUseSessionForm({ therapistId: "", notes: "" })
    setIsUseSessionDialogOpen(true)
  }

  const handleUseSession = async () => {
    if (!useSessionPurchase) return
    if (!useSessionForm.therapistId) { toast.error("กรุณาเลือกผู้รักษา"); return }
    setIsSaving(true)
    const res = await ttmPackagePurchaseApi.useSession(useSessionPurchase.id, {
      therapistId: useSessionForm.therapistId,
      notes: useSessionForm.notes,
    })
    if (res.error) toast.error("ตัดจำนวนครั้งไม่สำเร็จ: " + res.error)
    else {
      toast.success("ตัดจำนวนครั้งสำเร็จ")
      fetchPurchases()
      fetchUsageLogs(logFilterPurchaseId)
      setIsUseSessionDialogOpen(false)
    }
    setIsSaving(false)
  }

  // ---------- Usage Logs filter ----------
  const handleLogFilterChange = (value: string) => {
    setLogFilterPurchaseId(value)
    fetchUsageLogs(value)
  }

  const statusBadge = (status: string) => {
    if (status === "active") return <Badge className="bg-green-600 hover:bg-green-600">ใช้งานอยู่</Badge>
    if (status === "completed") return <Badge variant="secondary">ใช้ครบแล้ว</Badge>
    if (status === "expired") return <Badge variant="destructive">หมดอายุ</Badge>
    return <Badge variant="outline">{status}</Badge>
  }

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <header className="bg-background sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbPage>แพ็กเกจการรักษา (แพทย์แผนไทย)</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      </header>

      <div className="flex-1 p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">แพ็กเกจการรักษา (แพทย์แผนไทย)</h1>
          <p className="text-muted-foreground">จัดการแพ็กเกจ การซื้อ/ใช้งาน และประวัติการใช้ครั้ง</p>
        </div>

        <Tabs defaultValue="packages">
          <TabsList>
            <TabsTrigger value="packages"><Package className="h-4 w-4" />แพ็กเกจ</TabsTrigger>
            <TabsTrigger value="purchases"><Receipt className="h-4 w-4" />การซื้อ/ใช้งาน</TabsTrigger>
            <TabsTrigger value="logs"><History className="h-4 w-4" />ประวัติการใช้</TabsTrigger>
          </TabsList>

          {/* ============ Packages Tab ============ */}
          <TabsContent value="packages" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">รายการแพ็กเกจการรักษา</p>
              <Button onClick={openCreatePackageDialog}><Plus className="h-4 w-4 mr-2" />เพิ่มแพ็กเกจ</Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อแพ็กเกจ</TableHead>
                    <TableHead className="text-right">ราคาขาย</TableHead>
                    <TableHead className="text-right">จำนวนครั้ง</TableHead>
                    <TableHead className="text-right">วันหมดอายุ (วัน)</TableHead>
                    <TableHead>สถานะ</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingPackages ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : packages.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบแพ็กเกจ
                      </TableCell>
                    </TableRow>
                  ) : (
                    packages.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-medium">
                          {p.name}
                          {p.description && <p className="text-xs text-muted-foreground">{p.description}</p>}
                        </TableCell>
                        <TableCell className="text-right">{formatPrice(p.sellingPrice)}</TableCell>
                        <TableCell className="text-right">{p.totalSessions}</TableCell>
                        <TableCell className="text-right">{p.validityDays}</TableCell>
                        <TableCell><Badge variant={p.isActive ? "default" : "secondary"}>{p.isActive ? "ใช้งาน" : "ปิด"}</Badge></TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEditPackageDialog(p)}><Pencil className="h-4 w-4 mr-2" />แก้ไข</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setDeletingPackage(p); setIsDeletePackageDialogOpen(true) }} className="text-destructive"><Trash2 className="h-4 w-4 mr-2" />ลบ</DropdownMenuItem>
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

          {/* ============ Purchases Tab ============ */}
          <TabsContent value="purchases" className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">การซื้อแพ็กเกจและการใช้ครั้ง</p>
              <Button onClick={openPurchaseDialog}><Plus className="h-4 w-4 mr-2" />ขายแพ็กเกจ</Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>เลขที่</TableHead>
                    <TableHead>คนไข้</TableHead>
                    <TableHead>แพ็กเกจ</TableHead>
                    <TableHead className="text-right">จ่าย</TableHead>
                    <TableHead className="w-[160px]">คงเหลือ</TableHead>
                    <TableHead>สถานะ</TableHead>
                    <TableHead className="w-[70px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingPurchases ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : purchases.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        <Receipt className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบการซื้อ
                      </TableCell>
                    </TableRow>
                  ) : (
                    purchases.map((pur) => {
                      const pct = pur.totalSessions > 0 ? (pur.remainingSessions / pur.totalSessions) * 100 : 0
                      const canUse = pur.status === "active" && pur.remainingSessions > 0
                      return (
                        <TableRow key={pur.id}>
                          <TableCell className="font-mono text-xs">{pur.purchaseNumber}</TableCell>
                          <TableCell className="font-medium">{pur.patientName || "-"}</TableCell>
                          <TableCell>{pur.packageName || "-"}</TableCell>
                          <TableCell className="text-right">{formatPrice(pur.pricePaid)}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span>{pur.remainingSessions}/{pur.totalSessions} ครั้ง</span>
                                <span className="text-muted-foreground">ใช้ {pur.usedSessions}</span>
                              </div>
                              <Progress value={pct} className="h-2" />
                            </div>
                          </TableCell>
                          <TableCell>{statusBadge(pur.status)}</TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  disabled={!canUse}
                                  onClick={() => openUseSessionDialog(pur)}
                                >
                                  <Play className="h-4 w-4 mr-2" />ใช้ครั้ง
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ============ Usage Logs Tab ============ */}
          <TabsContent value="logs" className="space-y-4">
            <div className="flex items-center gap-3">
              <p className="text-sm text-muted-foreground">ประวัติการใช้ครั้ง</p>
              <Select value={logFilterPurchaseId} onValueChange={handleLogFilterChange}>
                <SelectTrigger className="w-[280px]">
                  <SelectValue placeholder="ทั้งหมด (ไม่กรอง)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">ทั้งหมด (ไม่กรอง)</SelectItem>
                  {purchases.map((pur) => (
                    <SelectItem key={pur.id} value={pur.id}>
                      {pur.purchaseNumber} - {pur.patientName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>คนไข้</TableHead>
                    <TableHead>การรักษา</TableHead>
                    <TableHead>ผู้รักษา</TableHead>
                    <TableHead>วันที่ใช้</TableHead>
                    <TableHead>หมายเหตุ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoadingLogs ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
                  ) : usageLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        <History className="h-8 w-8 mx-auto mb-2 opacity-50" />ไม่พบประวัติการใช้
                      </TableCell>
                    </TableRow>
                  ) : (
                    usageLogs.map((log) => {
                      const therapist = doctors.find((d) => d.id === log.therapistId)
                      return (
                        <TableRow key={log.id}>
                          <TableCell className="font-medium">{log.patientName || "-"}</TableCell>
                          <TableCell>{log.treatmentName || "-"}</TableCell>
                          <TableCell>{therapist?.name || log.therapistId}</TableCell>
                          <TableCell>{formatDate(log.usedAt)}</TableCell>
                          <TableCell className="text-muted-foreground">{log.notes || "-"}</TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* ============ Package Create/Edit Dialog ============ */}
      <Dialog open={isPackageDialogOpen} onOpenChange={setIsPackageDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPackage ? "แก้ไขแพ็กเกจ" : "เพิ่มแพ็กเกจใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลแพ็กเกจและรายการการรักษา</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ชื่อแพ็กเกจ *</Label>
              <Input value={packageForm.name} onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })} placeholder="ชื่อแพ็กเกจ" />
            </div>
            <div className="space-y-2">
              <Label>รายละเอียด</Label>
              <Textarea value={packageForm.description} onChange={(e) => setPackageForm({ ...packageForm, description: e.target.value })} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ราคาปกติ (บาท)</Label>
                <Input type="number" min="0" step="0.01" value={packageForm.originalPrice} onChange={(e) => setPackageForm({ ...packageForm, originalPrice: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>ราคาขาย (บาท)</Label>
                <Input type="number" min="0" step="0.01" value={packageForm.sellingPrice} onChange={(e) => setPackageForm({ ...packageForm, sellingPrice: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>จำนวนครั้งทั้งหมด</Label>
                <Input type="number" min="0" value={packageForm.totalSessions} onChange={(e) => setPackageForm({ ...packageForm, totalSessions: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>วันหมดอายุ (วัน)</Label>
                <Input type="number" min="0" value={packageForm.validityDays} onChange={(e) => setPackageForm({ ...packageForm, validityDays: parseInt(e.target.value) || 0 })} />
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>รายการการรักษาในแพ็กเกจ</Label>
                <Button type="button" variant="outline" size="sm" onClick={addPackageItem}><Plus className="h-4 w-4 mr-1" />เพิ่มรายการ</Button>
              </div>
              {packageItems.length === 0 ? (
                <p className="text-sm text-muted-foreground py-2">ยังไม่มีรายการการรักษา</p>
              ) : (
                <div className="space-y-2">
                  {packageItems.map((item, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Select value={item.treatmentTypeId} onValueChange={(v) => updatePackageItem(index, "treatmentTypeId", v)}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="เลือกการรักษา" />
                        </SelectTrigger>
                        <SelectContent>
                          {treatmentTypes.map((tt) => (
                            <SelectItem key={tt.id} value={tt.id}>{tt.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min="1"
                        className="w-24"
                        value={item.sessions}
                        onChange={(e) => updatePackageItem(index, "sessions", parseInt(e.target.value) || 1)}
                      />
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => removePackageItem(index)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <Label>เปิดใช้งาน</Label>
              <Switch checked={packageForm.isActive} onCheckedChange={(c) => setPackageForm({ ...packageForm, isActive: c })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPackageDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSavePackage} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingPackage ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ Purchase Dialog ============ */}
      <Dialog open={isPurchaseDialogOpen} onOpenChange={setIsPurchaseDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>ขายแพ็กเกจ</DialogTitle>
            <DialogDescription>เลือกแพ็กเกจและคนไข้เพื่อขาย</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>แพ็กเกจ *</Label>
              <Select value={purchaseForm.packageId} onValueChange={(v) => handlePurchaseFormChange("packageId", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="เลือกแพ็กเกจ" />
                </SelectTrigger>
                <SelectContent>
                  {packages.filter((p) => p.isActive).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} ({formatPrice(p.sellingPrice)})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>คนไข้ *</Label>
              <Select value={purchaseForm.patientId} onValueChange={(v) => handlePurchaseFormChange("patientId", v)}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="เลือกคนไข้" />
                </SelectTrigger>
                <SelectContent>
                  {patients.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{patientName(p)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>ราคาที่จ่าย (บาท)</Label>
              <Input type="number" min="0" step="0.01" value={purchaseForm.pricePaid} onChange={(e) => handlePurchaseFormChange("pricePaid", parseFloat(e.target.value) || 0)} />
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={purchaseForm.notes} onChange={(e) => handlePurchaseFormChange("notes", e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPurchaseDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSavePurchase} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "ขายแพ็กเกจ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ Use Session Dialog ============ */}
      <Dialog open={isUseSessionDialogOpen} onOpenChange={setIsUseSessionDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>ใช้ครั้ง (ตัดจำนวนครั้งอัตโนมัติ)</DialogTitle>
            <DialogDescription>
              {useSessionPurchase && (
                <>เลขที่ {useSessionPurchase.purchaseNumber} • คงเหลือ {useSessionPurchase.remainingSessions}/{useSessionPurchase.totalSessions} ครั้ง</>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>ผู้รักษา *</Label>
              <Select value={useSessionForm.therapistId} onValueChange={(v) => setUseSessionForm({ ...useSessionForm, therapistId: v })}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="เลือกผู้รักษา" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={useSessionForm.notes} onChange={(e) => setUseSessionForm({ ...useSessionForm, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUseSessionDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleUseSession} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : "ตัดจำนวนครั้ง"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============ Delete Package Dialog ============ */}
      <Dialog open={isDeletePackageDialogOpen} onOpenChange={setIsDeletePackageDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบแพ็กเกจ</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingPackage?.name}&quot; หรือไม่?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeletePackageDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDeletePackage} disabled={isSaving}>{isSaving ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
