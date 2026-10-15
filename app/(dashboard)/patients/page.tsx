"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Users, Phone, Mail, AlertTriangle, Eye, CreditCard, Loader2, Wifi, WifiOff, Upload } from "lucide-react"
import { io, type Socket } from "socket.io-client"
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
import { Label } from "@/components/ui/label"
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
import { useRouter } from "next/navigation"
import { patientApi, type Patient } from "@/lib/api"
import { PatientImportDialog } from "@/components/patient-import-dialog"

export default function PatientsPage() {
  const router = useRouter()
  const [patients, setPatients] = React.useState<Patient[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [isImportOpen, setIsImportOpen] = React.useState(false)
  const [editingPatient, setEditingPatient] = React.useState<Patient | null>(null)
  const [deletingPatient, setDeletingPatient] = React.useState<Patient | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)
  const [cardReaderStatus, setCardReaderStatus] = React.useState<"idle" | "connecting" | "waiting" | "reading" | "success" | "error">("idle")
  const socketRef = React.useRef<Socket | null>(null)

  const [formData, setFormData] = React.useState({
    firstName: "", lastName: "", idCard: "", dateOfBirth: "", gender: "", bloodType: "",
    address: "", phone: "", email: "", allergies: "", chronicDiseases: "", notes: "",
  })

  const fetchPatients = async () => {
    setIsLoading(true)
    const response = await patientApi.list(search || undefined)
    if (response.data) {
      setPatients(response.data)
    }
    setIsLoading(false)
  }

  React.useEffect(() => { fetchPatients() }, [])

  const handleSearch = () => { fetchPatients() }

  // Cleanup socket when dialog closes
  React.useEffect(() => {
    if (!isDialogOpen && socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
      setCardReaderStatus("idle")
    }
  }, [isDialogOpen])

  const readSmartCard = () => {
    if (socketRef.current) {
      socketRef.current.disconnect()
      socketRef.current = null
    }
    setCardReaderStatus("connecting")
    const socket = io("http://localhost:9898", { transports: ["polling", "websocket"], timeout: 8000, reconnection: false, forceNew: true })
    socketRef.current = socket

    socket.on("connect", () => {
      setCardReaderStatus("waiting")
      socket.emit("set-query", { query: ["cid", "name", "dob", "gender", "address"] })
    })

    socket.on("connect_error", () => {
      setCardReaderStatus("error")
      toast.error("ไม่สามารถเชื่อมต่อเครื่องอ่านบัตรได้ กรุณาตรวจสอบว่าโปรแกรม Smart Card Reader กำลังทำงานอยู่")
      socket.disconnect()
    })

    socket.on("smc-data", (resp: Record<string, unknown>) => {
      setCardReaderStatus("success")
      // middleware wraps actual card data inside resp.data
      const raw = (resp.data || resp) as Record<string, unknown>
      console.log("[SmartCard] smc-data received:", JSON.stringify(raw))
      const update: Partial<typeof formData> = {}

      // CID
      if (raw.cid) update.idCard = String(raw.cid)

      // Name — middleware returns { prefix, firstname, lastname } or thai encoded strings
      const name = raw.name as Record<string, string> | undefined
      if (name) {
        if (name.firstname) update.firstName = name.firstname.trim()
        if (name.lastname) update.lastName = name.lastname.trim()
      }

      // Date of birth: thai-smartcard-nodejs may return YYYYMMDD (Buddhist Era) or other formats
      if (raw.dob) {
        const dobStr = String(raw.dob).trim()
        console.log("[SmartCard] Raw dob:", dobStr)
        let ceYear = 0, month = "", day = ""
        if (dobStr.length === 8 && !dobStr.includes("/") && !dobStr.includes("-")) {
          // YYYYMMDD format (Buddhist Era)
          ceYear = parseInt(dobStr.substring(0, 4), 10) - 543
          month = dobStr.substring(4, 6)
          day = dobStr.substring(6, 8)
        } else if (dobStr.includes("/")) {
          // DD/MM/YYYY format (Buddhist Era)
          const parts = dobStr.split("/")
          if (parts.length === 3) {
            day = parts[0].padStart(2, "0")
            month = parts[1].padStart(2, "0")
            ceYear = parseInt(parts[2], 10)
            if (ceYear > 2400) ceYear -= 543
          }
        } else if (dobStr.includes("-")) {
          // YYYY-MM-DD format (Buddhist Era)
          const parts = dobStr.split("-")
          if (parts.length === 3) {
            ceYear = parseInt(parts[0], 10)
            if (ceYear > 2400) ceYear -= 543
            month = parts[1].padStart(2, "0")
            day = parts[2].padStart(2, "0")
          }
        }
        if (ceYear > 0 && month && day) {
          update.dateOfBirth = `${ceYear}-${month}-${day}`
          console.log("[SmartCard] Parsed dob:", update.dateOfBirth)
        }
      }

      // Gender: 1 = male, 2 = female
      if (raw.gender) {
        const g = String(raw.gender)
        if (g === "1") update.gender = "male"
        else if (g === "2") update.gender = "female"
      }

      // Address
      if (raw.address) {
        const addr = raw.address as Record<string, string>
        const parts = [
          addr.houseNo && `${addr.houseNo}`,
          addr.village && `หมู่ ${addr.village}`,
          addr.lane && `ซ.${addr.lane}`,
          addr.road && `ถ.${addr.road}`,
          addr.subDistrict && `ต.${addr.subDistrict}`,
          addr.district && `อ.${addr.district}`,
          addr.province && `จ.${addr.province}`,
        ].filter(Boolean)
        if (parts.length > 0) update.address = parts.join(" ")
      }

      console.log("[SmartCard] Parsed update:", JSON.stringify(update))
      setFormData(prev => ({ ...prev, ...update }))
      toast.success("อ่านบัตรประชาชนสำเร็จ")
      socket.disconnect()
    })

    socket.on("smc-error", () => {
      setCardReaderStatus("error")
      toast.error("เกิดข้อผิดพลาดในการอ่านบัตร กรุณาลองใหม่")
    })

    socket.on("smc-removed", () => {
      if (cardReaderStatus === "waiting") {
        toast.info("บัตรถูกถอดออก กรุณาเสียบบัตรใหม่")
      }
    })
  }

  const openCreateDialog = () => {
    setEditingPatient(null)
    setFormData({ firstName: "", lastName: "", idCard: "", dateOfBirth: "", gender: "", bloodType: "", address: "", phone: "", email: "", allergies: "", chronicDiseases: "", notes: "" })
    setIsDialogOpen(true)
  }

  const openEditDialog = (p: Patient) => {
    setEditingPatient(p)
    setFormData({
      firstName: p.firstName, lastName: p.lastName, idCard: p.idCard,
      dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split("T")[0] : "",
      gender: p.gender, bloodType: p.bloodType, address: p.address,
      phone: p.phone, email: p.email, allergies: p.allergies,
      chronicDiseases: p.chronicDiseases, notes: p.notes,
    })
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.firstName || !formData.lastName) {
      toast.error("กรุณากรอกชื่อและนามสกุล")
      return
    }
    setIsSaving(true)
    if (editingPatient) {
      const res = await patientApi.update(editingPatient.id, formData)
      if (res.error) { toast.error("แก้ไขไม่สำเร็จ: " + res.error) }
      else { toast.success("แก้ไขข้อมูลคนไข้สำเร็จ"); fetchPatients(); setIsDialogOpen(false) }
    } else {
      const res = await patientApi.create(formData)
      if (res.error) { toast.error("เพิ่มไม่สำเร็จ: " + res.error) }
      else { toast.success("เพิ่มคนไข้สำเร็จ"); fetchPatients(); setIsDialogOpen(false) }
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingPatient) return
    setIsSaving(true)
    const res = await patientApi.delete(deletingPatient.id)
    if (res.error) { toast.error("ลบไม่สำเร็จ: " + res.error) }
    else { toast.success("ลบคนไข้สำเร็จ"); fetchPatients(); setIsDeleteDialogOpen(false) }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbPage>ทะเบียนคนไข้</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">ทะเบียนคนไข้</h1>
            <p className="text-muted-foreground">จัดการข้อมูลคนไข้ทั้งหมด</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setIsImportOpen(true)}>
              <Upload className="h-4 w-4 mr-2" />
              นำเข้าคนไข้
            </Button>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              เพิ่มคนไข้
            </Button>
          </div>
        </div>

        <div className="flex gap-2 max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="ค้นหาชื่อ, เบอร์โทร, เลขบัตร..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-9"
            />
          </div>
          <Button variant="outline" onClick={handleSearch}>ค้นหา</Button>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อ-นามสกุล</TableHead>
                <TableHead>เบอร์โทร</TableHead>
                <TableHead>เพศ</TableHead>
                <TableHead>กรุ๊ปเลือด</TableHead>
                <TableHead>แพ้ยา</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8">กำลังโหลด...</TableCell></TableRow>
              ) : patients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    ไม่พบข้อมูลคนไข้
                  </TableCell>
                </TableRow>
              ) : (
                patients.map((p) => (
                  <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.push(`/patients/${p.id}`)}>
                    <TableCell className="font-medium">{p.firstName} {p.lastName}</TableCell>
                    <TableCell>
                      {p.phone ? <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{p.phone}</span> : "-"}
                    </TableCell>
                    <TableCell>{p.gender === "male" ? "ชาย" : p.gender === "female" ? "หญิง" : p.gender || "-"}</TableCell>
                    <TableCell>{p.bloodType || "-"}</TableCell>
                    <TableCell>
                      {p.allergies ? (
                        <Badge variant="destructive" className="text-xs">
                          <AlertTriangle className="h-3 w-3 mr-1" />{p.allergies.substring(0, 20)}{p.allergies.length > 20 ? "..." : ""}
                        </Badge>
                      ) : "-"}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); router.push(`/patients/${p.id}`) }}>
                            <Eye className="h-4 w-4 mr-2" />ดูข้อมูล
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); openEditDialog(p) }}>
                            <Pencil className="h-4 w-4 mr-2" />แก้ไข
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => { e.stopPropagation(); setDeletingPatient(p); setIsDeleteDialogOpen(true) }} className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />ลบ
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPatient ? "แก้ไขข้อมูลคนไข้" : "เพิ่มคนไข้ใหม่"}</DialogTitle>
            <DialogDescription>กรอกข้อมูลคนไข้</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Smart Card Reader Button */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={cardReaderStatus === "success" ? "default" : "outline"}
                className={cardReaderStatus === "success" ? "bg-green-600 hover:bg-green-700" : ""}
                onClick={readSmartCard}
                disabled={cardReaderStatus === "connecting" || cardReaderStatus === "reading"}
              >
                {cardReaderStatus === "connecting" || cardReaderStatus === "reading" ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />กำลังอ่านบัตร...</>
                ) : cardReaderStatus === "waiting" ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />รอเสียบบัตร...</>
                ) : cardReaderStatus === "success" ? (
                  <><CreditCard className="h-4 w-4 mr-2" />อ่านบัตรสำเร็จ ✓</>
                ) : cardReaderStatus === "error" ? (
                  <><WifiOff className="h-4 w-4 mr-2" />ลองอ่านบัตรอีกครั้ง</>
                ) : (
                  <><CreditCard className="h-4 w-4 mr-2" />อ่านบัตรประชาชน</>
                )}
              </Button>
              {cardReaderStatus === "idle" && (
                <span className="text-xs text-muted-foreground">เสียบบัตรแล้วกดปุ่มนี้</span>
              )}
              {cardReaderStatus === "waiting" && (
                <span className="text-xs text-amber-600 flex items-center gap-1"><Wifi className="h-3 w-3" />เชื่อมต่อแล้ว กรุณาเสียบบัตร</span>
              )}
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>ชื่อ *</Label>
                <Input value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} placeholder="ชื่อ" />
              </div>
              <div className="space-y-2">
                <Label>นามสกุล *</Label>
                <Input value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} placeholder="นามสกุล" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เลขบัตรประชาชน</Label>
                <Input value={formData.idCard} onChange={(e) => setFormData({ ...formData, idCard: e.target.value })} placeholder="เลขบัตร 13 หลัก" />
              </div>
              <div className="space-y-2">
                <Label>วันเกิด</Label>
                <Input type="date" value={formData.dateOfBirth} onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เพศ</Label>
                <Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกเพศ" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">ชาย</SelectItem>
                    <SelectItem value="female">หญิง</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>กรุ๊ปเลือด</Label>
                <Select value={formData.bloodType} onValueChange={(v) => setFormData({ ...formData, bloodType: v })}>
                  <SelectTrigger><SelectValue placeholder="เลือกกรุ๊ปเลือด" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">A</SelectItem>
                    <SelectItem value="B">B</SelectItem>
                    <SelectItem value="AB">AB</SelectItem>
                    <SelectItem value="O">O</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>เบอร์โทร</Label>
                <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="0xx-xxx-xxxx" />
              </div>
              <div className="space-y-2">
                <Label>อีเมล</Label>
                <Input value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>ที่อยู่</Label>
              <Textarea value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} rows={2} />
            </div>
            <Separator />
            <div className="space-y-2">
              <Label className="text-destructive flex items-center gap-1"><AlertTriangle className="h-4 w-4" />แพ้ยา</Label>
              <Textarea value={formData.allergies} onChange={(e) => setFormData({ ...formData, allergies: e.target.value })} placeholder="ระบุยาที่แพ้..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>โรคประจำตัว</Label>
              <Textarea value={formData.chronicDiseases} onChange={(e) => setFormData({ ...formData, chronicDiseases: e.target.value })} placeholder="ระบุโรคประจำตัว..." rows={2} />
            </div>
            <div className="space-y-2">
              <Label>หมายเหตุ</Label>
              <Textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={isSaving}>{isSaving ? "กำลังบันทึก..." : editingPatient ? "อัพเดท" : "เพิ่ม"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PatientImportDialog
        open={isImportOpen}
        onOpenChange={setIsImportOpen}
        existingPatients={patients}
        onImported={fetchPatients}
      />

      {/* Delete Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบคนไข้</DialogTitle>
            <DialogDescription>คุณต้องการลบ &quot;{deletingPatient?.firstName} {deletingPatient?.lastName}&quot; หรือไม่?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>ยกเลิก</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>{isSaving ? "กำลังลบ..." : "ลบ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
