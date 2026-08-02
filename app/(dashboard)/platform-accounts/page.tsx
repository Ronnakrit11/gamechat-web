"use client"

import * as React from "react"
import { Plus, Trash2, Edit, RefreshCw, UserCog, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import {
  platformAccountApi,
  platformPackageApi,
  platformTenantApi,
  type PlatformAccount,
  type PlatformPackage,
  type PlatformTenant,
} from "@/lib/api"

export default function PlatformAccountsPage() {
  const [accounts, setAccounts] = React.useState<PlatformAccount[]>([])
  const [packages, setPackages] = React.useState<PlatformPackage[]>([])
  const [tenants, setTenants] = React.useState<PlatformTenant[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [renewingId, setRenewingId] = React.useState<string | null>(null)
  const [selectedAccount, setSelectedAccount] = React.useState<PlatformAccount | null>(null)

  const [createForm, setCreateForm] = React.useState({
    email: "",
    password: "",
    name: "",
    role: "owner" as "owner" | "user",
    tenantId: "",
    packageId: "",
  })

  const [editForm, setEditForm] = React.useState({
    name: "",
    packageId: "",
  })

  const fetchAll = async () => {
    setIsLoading(true)
    const [accRes, pkgRes, tenRes] = await Promise.all([
      platformAccountApi.list(),
      platformPackageApi.list(),
      platformTenantApi.list(),
    ])
    if (accRes.data) setAccounts(accRes.data)
    else if (accRes.error) toast.error(accRes.error)
    if (pkgRes.data) setPackages(pkgRes.data.filter((p) => p.isActive))
    if (tenRes.data) setTenants(tenRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => {
    fetchAll()
  }, [])

  const resetCreateForm = () =>
    setCreateForm({ email: "", password: "", name: "", role: "owner", tenantId: "", packageId: "" })

  const handleCreate = async () => {
    if (!createForm.email || !createForm.password || !createForm.name) {
      toast.error("กรุณากรอกข้อมูลให้ครบ")
      return
    }
    if (createForm.role === "user" && !createForm.tenantId) {
      toast.error("กรุณาเลือกบริษัท/Workspace สำหรับ user")
      return
    }

    setIsSubmitting(true)
    const response = await platformAccountApi.create({
      email: createForm.email,
      password: createForm.password,
      name: createForm.name,
      role: createForm.role,
      tenantId: createForm.role === "user" ? createForm.tenantId : undefined,
      packageId: createForm.packageId || undefined,
    })
    setIsSubmitting(false)

    if (response.data) {
      setAccounts([response.data, ...accounts])
      setIsCreateOpen(false)
      resetCreateForm()
      toast.success("สร้างบัญชีสำเร็จ")
      fetchAll()
    } else {
      toast.error(response.error || "สร้างบัญชีไม่สำเร็จ")
    }
  }

  const openEditDialog = (account: PlatformAccount) => {
    setSelectedAccount(account)
    setEditForm({ name: account.name, packageId: account.platformPackageId || "" })
    setIsEditOpen(true)
  }

  const handleEdit = async () => {
    if (!selectedAccount) return
    setIsSubmitting(true)
    const response = await platformAccountApi.update(selectedAccount.id, editForm)
    setIsSubmitting(false)

    if (response.data) {
      setAccounts(accounts.map((a) => (a.id === selectedAccount.id ? response.data! : a)))
      setIsEditOpen(false)
      setSelectedAccount(null)
      toast.success("อัปเดตบัญชีสำเร็จ")
    } else {
      toast.error(response.error || "อัปเดตบัญชีไม่สำเร็จ")
    }
  }

  const handleRenew = async (account: PlatformAccount) => {
    if (!account.platformPackageId) {
      toast.error("บัญชีนี้ยังไม่มีแพคเกจ ไม่สามารถต่ออายุได้")
      return
    }
    setRenewingId(account.id)
    const response = await platformAccountApi.renew(account.id)
    setRenewingId(null)

    if (response.data) {
      setAccounts(accounts.map((a) => (a.id === account.id ? response.data! : a)))
      toast.success(`ต่ออายุ ${account.email} สำเร็จ`)
    } else {
      toast.error(response.error || "ต่ออายุไม่สำเร็จ")
    }
  }

  const handleDelete = async (account: PlatformAccount) => {
    if (!confirm(`ต้องการลบบัญชี ${account.email} ใช่หรือไม่?`)) return

    const response = await platformAccountApi.delete(account.id)
    if (!response.error) {
      setAccounts(accounts.filter((a) => a.id !== account.id))
      toast.success("ลบบัญชีสำเร็จ")
    } else {
      toast.error(response.error || "ลบบัญชีไม่สำเร็จ")
    }
  }

  const formatExpiryDate = (expiresAt: string | null) => {
    if (!expiresAt) return <span className="text-muted-foreground">-</span>
    const date = new Date(expiresAt)
    const now = new Date()
    const isExpired = date < now
    return (
      <span className={isExpired ? "text-destructive font-medium" : ""}>
        {date.toLocaleDateString("th-TH")} {isExpired && "(หมดอายุ)"}
      </span>
    )
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Platform Accounts</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">จัดการบัญชี Owner / User</h2>
            <p className="text-muted-foreground">
              สร้างบัญชี owner (บริษัทใหม่) หรือ user (พนักงานในบริษัทที่มีอยู่) ทั่วทั้งแพลตฟอร์ม
            </p>
          </div>
          <Dialog
            open={isCreateOpen}
            onOpenChange={(open) => {
              setIsCreateOpen(open)
              if (open) resetCreateForm()
            }}
          >
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                เพิ่มบัญชี
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>สร้างบัญชีใหม่</DialogTitle>
                <DialogDescription>
                  Owner จะได้ Workspace/บริษัทใหม่แยกต่างหาก ส่วน User จะถูกเพิ่มเข้าบริษัทที่เลือก
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">ชื่อ *</Label>
                  <Input
                    id="name"
                    placeholder="John Doe"
                    value={createForm.name}
                    onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="john@example.com"
                    value={createForm.email}
                    onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="role">Role</Label>
                  <Select
                    value={createForm.role}
                    onValueChange={(value) =>
                      setCreateForm({ ...createForm, role: value as "owner" | "user", tenantId: "" })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owner">Owner (บริษัทใหม่)</SelectItem>
                      <SelectItem value="user">User (บริษัทที่มีอยู่)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {createForm.role === "user" && (
                  <div className="grid gap-2">
                    <Label>บริษัท / Workspace *</Label>
                    <Select
                      value={createForm.tenantId}
                      onValueChange={(value) => setCreateForm({ ...createForm, tenantId: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="เลือกบริษัท" />
                      </SelectTrigger>
                      <SelectContent>
                        {tenants.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="grid gap-2">
                  <Label>แพคเกจ</Label>
                  <Select
                    value={createForm.packageId}
                    onValueChange={(value) => setCreateForm({ ...createForm, packageId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="ไม่กำหนดแพคเกจ" />
                    </SelectTrigger>
                    <SelectContent>
                      {packages.map((pkg) => (
                        <SelectItem key={pkg.id} value={pkg.id}>
                          {pkg.name} ({pkg.durationDays} วัน, {pkg.modules?.length || 0} โมดูล)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                  ยกเลิก
                </Button>
                <Button onClick={handleCreate} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  สร้างบัญชี
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>บัญชีทั้งหมด</CardTitle>
            <CardDescription>Owner และ User ทุกบริษัทในแพลตฟอร์ม</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : accounts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <UserCog className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">ยังไม่มีบัญชี</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อ</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>บริษัท</TableHead>
                    <TableHead>แพคเกจ</TableHead>
                    <TableHead>หมดอายุ</TableHead>
                    <TableHead className="text-right">จัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {accounts.map((account) => (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">{account.name}</TableCell>
                      <TableCell>{account.email}</TableCell>
                      <TableCell>
                        <Badge variant={account.role === "owner" ? "default" : "secondary"}>
                          {account.role}
                        </Badge>
                      </TableCell>
                      <TableCell>{account.tenantName || "-"}</TableCell>
                      <TableCell>{account.platformPackageName || "-"}</TableCell>
                      <TableCell>{formatExpiryDate(account.platformPackageExpiresAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!account.platformPackageId || renewingId === account.id}
                            onClick={() => handleRenew(account)}
                            title="ต่ออายุแพคเกจ"
                          >
                            {renewingId === account.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openEditDialog(account)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="destructive" size="sm" onClick={() => handleDelete(account)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Edit Dialog */}
        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>แก้ไขบัญชี</DialogTitle>
              <DialogDescription>อัปเดตชื่อหรือเปลี่ยนแพคเกจ (จะคำนวณวันหมดอายุใหม่)</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">ชื่อ</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>แพคเกจ</Label>
                <Select
                  value={editForm.packageId}
                  onValueChange={(value) => setEditForm({ ...editForm, packageId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกแพคเกจ" />
                  </SelectTrigger>
                  <SelectContent>
                    {packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name} ({pkg.durationDays} วัน)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  เปลี่ยนแพคเกจจะตั้งวันหมดอายุใหม่ = วันนี้ + จำนวนวันของแพคเกจ
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                ยกเลิก
              </Button>
              <Button onClick={handleEdit} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                บันทึก
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
