"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Package as PackageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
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
  platformPackageApi,
  platformModuleApi,
  type PlatformPackage,
  type PlatformModule,
} from "@/lib/api"

export default function PlatformPackagesPage() {
  const [packages, setPackages] = React.useState<PlatformPackage[]>([])
  const [modules, setModules] = React.useState<PlatformModule[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingPackage, setEditingPackage] = React.useState<PlatformPackage | null>(null)
  const [deletingPackage, setDeletingPackage] = React.useState<PlatformPackage | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "",
    description: "",
    durationDays: 30,
    modules: [] as string[],
    isActive: true,
    isDefaultTrial: false,
  })

  const moduleGroups = React.useMemo(() => {
    const groups = new Map<string, PlatformModule[]>()
    for (const m of modules) {
      if (!groups.has(m.group)) groups.set(m.group, [])
      groups.get(m.group)!.push(m)
    }
    return Array.from(groups.entries())
  }, [modules])

  const fetchData = async () => {
    setIsLoading(true)
    const [pkgRes, modRes] = await Promise.all([platformPackageApi.list(), platformModuleApi.list()])
    if (pkgRes.data) setPackages(pkgRes.data)
    else if (pkgRes.error) toast.error("Failed to load packages: " + pkgRes.error)
    if (modRes.data) setModules(modRes.data)
    setIsLoading(false)
  }

  React.useEffect(() => {
    fetchData()
  }, [])

  const filteredPackages = React.useMemo(() => {
    return packages.filter(
      (pkg) =>
        pkg.name.toLowerCase().includes(search.toLowerCase()) ||
        pkg.description?.toLowerCase().includes(search.toLowerCase())
    )
  }, [packages, search])

  const openCreateDialog = () => {
    setEditingPackage(null)
    setFormData({ name: "", description: "", durationDays: 30, modules: [], isActive: true, isDefaultTrial: false })
    setIsDialogOpen(true)
  }

  const openEditDialog = (pkg: PlatformPackage) => {
    setEditingPackage(pkg)
    setFormData({
      name: pkg.name,
      description: pkg.description || "",
      durationDays: pkg.durationDays,
      modules: pkg.modules || [],
      isActive: pkg.isActive,
      isDefaultTrial: pkg.isDefaultTrial,
    })
    setIsDialogOpen(true)
  }

  const openDeleteDialog = (pkg: PlatformPackage) => {
    setDeletingPackage(pkg)
    setIsDeleteDialogOpen(true)
  }

  const toggleModule = (key: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      modules: checked ? [...prev.modules, key] : prev.modules.filter((m) => m !== key),
    }))
  }

  const toggleGroup = (groupKeys: string[], checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      modules: checked
        ? Array.from(new Set([...prev.modules, ...groupKeys]))
        : prev.modules.filter((m) => !groupKeys.includes(m)),
    }))
  }

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Please enter a package name")
      return
    }

    setIsSaving(true)

    if (editingPackage) {
      const response = await platformPackageApi.update(editingPackage.id, formData)
      if (response.error) {
        toast.error("Failed to update package: " + response.error)
      } else {
        toast.success("Package updated successfully")
        fetchData()
        setIsDialogOpen(false)
      }
    } else {
      const response = await platformPackageApi.create(formData)
      if (response.error) {
        toast.error("Failed to create package: " + response.error)
      } else {
        toast.success("Package created successfully")
        fetchData()
        setIsDialogOpen(false)
      }
    }

    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingPackage) return

    setIsSaving(true)
    const response = await platformPackageApi.delete(deletingPackage.id)
    if (response.error) {
      toast.error("Failed to delete package: " + response.error)
    } else {
      toast.success("Package deleted successfully")
      fetchData()
      setIsDeleteDialogOpen(false)
    }
    setIsSaving(false)
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Platform Packages</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">แพคเกจแพลตฟอร์ม</h1>
            <p className="text-muted-foreground">กำหนดว่าแต่ละแพคเกจใช้งานเมนู/โมดูลอะไรได้บ้าง และอายุการใช้งาน</p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            เพิ่มแพคเกจ
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="ค้นหาแพคเกจ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ชื่อแพคเกจ</TableHead>
                <TableHead>อายุการใช้งาน</TableHead>
                <TableHead>จำนวนโมดูล</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredPackages.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <PackageIcon className="h-8 w-8" />
                      ยังไม่มีแพคเกจ
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPackages.map((pkg) => (
                  <TableRow key={pkg.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium flex items-center gap-1.5">
                          {pkg.name}
                          {pkg.isDefaultTrial && (
                            <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-700 border-purple-200">
                              Trial เริ่มต้น
                            </Badge>
                          )}
                        </div>
                        {pkg.description && (
                          <div className="text-sm text-muted-foreground">{pkg.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{pkg.durationDays} วัน</TableCell>
                    <TableCell>{pkg.modules?.length || 0} โมดูล</TableCell>
                    <TableCell>
                      <Badge variant={pkg.isActive ? "default" : "secondary"}>
                        {pkg.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(pkg)}>
                            <Pencil className="h-4 w-4 mr-2" />
                            แก้ไข
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openDeleteDialog(pkg)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            ลบ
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
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPackage ? "แก้ไขแพคเกจ" : "เพิ่มแพคเกจใหม่"}</DialogTitle>
            <DialogDescription>
              เลือกเมนู/โมดูลที่แพคเกจนี้อนุญาตให้ใช้งาน และกำหนดอายุการใช้งาน (วัน)
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">ชื่อแพคเกจ *</Label>
              <Input
                id="name"
                placeholder="เช่น Basic, Pro, Enterprise"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">รายละเอียด</Label>
              <Input
                id="description"
                placeholder="คำอธิบายแพคเกจ"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="durationDays">อายุการใช้งาน (วัน)</Label>
              <Input
                id="durationDays"
                type="number"
                min="1"
                value={formData.durationDays}
                onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) || 30 })}
              />
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">โมดูลที่ใช้งานได้</Label>
                <span className="text-xs text-muted-foreground">{formData.modules.length} เลือกแล้ว</span>
              </div>
              <ScrollArea className="h-[320px] border rounded-md p-3">
                <div className="space-y-4">
                  {moduleGroups.map(([group, items]) => {
                    const groupKeys = items.map((m) => m.key)
                    const allChecked = groupKeys.every((k) => formData.modules.includes(k))
                    const someChecked = groupKeys.some((k) => formData.modules.includes(k))
                    return (
                      <div key={group} className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={allChecked ? true : someChecked ? "indeterminate" : false}
                            onCheckedChange={(checked) => toggleGroup(groupKeys, checked === true)}
                          />
                          <span className="text-sm font-medium">{group}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 pl-6">
                          {items.map((m) => (
                            <label key={m.key} className="flex items-center gap-2 text-sm cursor-pointer">
                              <Checkbox
                                checked={formData.modules.includes(m.key)}
                                onCheckedChange={(checked) => toggleModule(m.key, checked === true)}
                              />
                              {m.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>เปิดใช้งาน</Label>
                <p className="text-sm text-muted-foreground">เปิดให้เลือกแพคเกจนี้สำหรับบัญชีใหม่</p>
              </div>
              <Switch
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>แพคเกจทดลองเริ่มต้น (Google Sign-In)</Label>
                <p className="text-sm text-muted-foreground">มอบแพคเกจนี้ให้อัตโนมัติเมื่อมีคนสมัครใหม่ผ่าน Google — เลือกได้ทีละ 1 แพคเกจ</p>
              </div>
              <Switch
                checked={formData.isDefaultTrial}
                onCheckedChange={(checked) => setFormData({ ...formData, isDefaultTrial: checked })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? "กำลังบันทึก..." : editingPackage ? "บันทึก" : "สร้างแพคเกจ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ลบแพคเกจ</DialogTitle>
            <DialogDescription>
              ต้องการลบ &quot;{deletingPackage?.name}&quot; ใช่หรือไม่? การกระทำนี้ไม่สามารถย้อนกลับได้
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              ยกเลิก
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
              {isSaving ? "กำลังลบ..." : "ลบ"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
