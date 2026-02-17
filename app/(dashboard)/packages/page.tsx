"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, MoreHorizontal, Search, Package as PackageIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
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
import { packageApi, type Package } from "@/lib/api"

export default function PackagesPage() {
  const [packages, setPackages] = React.useState<Package[]>([])
  const [search, setSearch] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isDialogOpen, setIsDialogOpen] = React.useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false)
  const [editingPackage, setEditingPackage] = React.useState<Package | null>(null)
  const [deletingPackage, setDeletingPackage] = React.useState<Package | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const [formData, setFormData] = React.useState({
    name: "",
    description: "",
    durationDays: 30,
    maxLineAccounts: 0,
    maxWhatsappAccounts: 0,
    maxFacebookPages: 0,
    maxTelegramAccounts: 0,
    maxInstagramAccounts: 0,
    isActive: true,
  })

  const fetchPackages = async () => {
    setIsLoading(true)
    const response = await packageApi.list()
    if (response.data) {
      setPackages(response.data)
    } else if (response.error) {
      toast.error("Failed to load packages: " + response.error)
    }
    setIsLoading(false)
  }

  React.useEffect(() => {
    fetchPackages()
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
    setFormData({
      name: "",
      description: "",
      durationDays: 30,
      maxLineAccounts: 0,
      maxWhatsappAccounts: 0,
      maxFacebookPages: 0,
      maxTelegramAccounts: 0,
      maxInstagramAccounts: 0,
      isActive: true,
    })
    setIsDialogOpen(true)
  }

  const openEditDialog = (pkg: Package) => {
    setEditingPackage(pkg)
    setFormData({
      name: pkg.name,
      description: pkg.description || "",
      durationDays: pkg.durationDays,
      maxLineAccounts: pkg.maxLineAccounts,
      maxWhatsappAccounts: pkg.maxWhatsappAccounts,
      maxFacebookPages: pkg.maxFacebookPages,
      maxTelegramAccounts: pkg.maxTelegramAccounts,
      maxInstagramAccounts: pkg.maxInstagramAccounts,
      isActive: pkg.isActive,
    })
    setIsDialogOpen(true)
  }

  const openDeleteDialog = (pkg: Package) => {
    setDeletingPackage(pkg)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Please enter a package name")
      return
    }

    setIsSaving(true)

    if (editingPackage) {
      const response = await packageApi.update(editingPackage.id, formData)
      if (response.error) {
        toast.error("Failed to update package: " + response.error)
      } else {
        toast.success("Package updated successfully")
        fetchPackages()
        setIsDialogOpen(false)
      }
    } else {
      const response = await packageApi.create(formData)
      if (response.error) {
        toast.error("Failed to create package: " + response.error)
      } else {
        toast.success("Package created successfully")
        fetchPackages()
        setIsDialogOpen(false)
      }
    }

    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!deletingPackage) return

    setIsSaving(true)
    const response = await packageApi.delete(deletingPackage.id)
    if (response.error) {
      toast.error("Failed to delete package: " + response.error)
    } else {
      toast.success("Package deleted successfully")
      fetchPackages()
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
              <BreadcrumbPage>Package Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Packages</h1>
            <p className="text-muted-foreground">Manage subscription packages for your users</p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Package
          </Button>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search packages..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>LINE</TableHead>
                <TableHead>WhatsApp</TableHead>
                <TableHead>Facebook</TableHead>
                <TableHead>Telegram</TableHead>
                <TableHead>Instagram</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[70px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredPackages.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No packages found
                  </TableCell>
                </TableRow>
              ) : (
                filteredPackages.map((pkg) => (
                  <TableRow key={pkg.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{pkg.name}</div>
                        {pkg.description && (
                          <div className="text-sm text-muted-foreground">{pkg.description}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{pkg.durationDays} days</TableCell>
                    <TableCell>{pkg.maxLineAccounts}</TableCell>
                    <TableCell>{pkg.maxWhatsappAccounts}</TableCell>
                    <TableCell>{pkg.maxFacebookPages}</TableCell>
                    <TableCell>{pkg.maxTelegramAccounts}</TableCell>
                    <TableCell>{pkg.maxInstagramAccounts}</TableCell>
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
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => openDeleteDialog(pkg)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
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
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPackage ? "Edit Package" : "Add New Package"}</DialogTitle>
            <DialogDescription>
              {editingPackage
                ? "Update the package details."
                : "Create a new subscription package with channel limits."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Package Name *</Label>
              <Input
                id="name"
                placeholder="e.g., Basic, Pro, Enterprise"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Package description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="durationDays">Duration (days)</Label>
              <Input
                id="durationDays"
                type="number"
                min="1"
                value={formData.durationDays}
                onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) || 30 })}
              />
            </div>

            <Separator />

            <div className="space-y-3">
              <Label className="text-base font-semibold">Channel Limits</Label>
              <p className="text-sm text-muted-foreground">
                Set the maximum number of accounts for each channel type (0 = not allowed)
              </p>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxLineAccounts">LINE Accounts</Label>
                  <Input
                    id="maxLineAccounts"
                    type="number"
                    min="0"
                    value={formData.maxLineAccounts}
                    onChange={(e) => setFormData({ ...formData, maxLineAccounts: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxWhatsappAccounts">WhatsApp Accounts</Label>
                  <Input
                    id="maxWhatsappAccounts"
                    type="number"
                    min="0"
                    value={formData.maxWhatsappAccounts}
                    onChange={(e) => setFormData({ ...formData, maxWhatsappAccounts: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxFacebookPages">Facebook Pages</Label>
                  <Input
                    id="maxFacebookPages"
                    type="number"
                    min="0"
                    value={formData.maxFacebookPages}
                    onChange={(e) => setFormData({ ...formData, maxFacebookPages: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxTelegramAccounts">Telegram Accounts</Label>
                  <Input
                    id="maxTelegramAccounts"
                    type="number"
                    min="0"
                    value={formData.maxTelegramAccounts}
                    onChange={(e) => setFormData({ ...formData, maxTelegramAccounts: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxInstagramAccounts">Instagram Accounts</Label>
                  <Input
                    id="maxInstagramAccounts"
                    type="number"
                    min="0"
                    value={formData.maxInstagramAccounts}
                    onChange={(e) => setFormData({ ...formData, maxInstagramAccounts: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Active</Label>
                <p className="text-sm text-muted-foreground">
                  Enable this package for new subscriptions
                </p>
              </div>
              <Switch
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? "Saving..." : editingPackage ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Package</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &quot;{deletingPackage?.name}&quot;? This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isSaving}>
              {isSaving ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
