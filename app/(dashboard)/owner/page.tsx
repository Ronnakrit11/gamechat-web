"use client"

import * as React from "react"
import { Plus, Trash2, Edit, UserCog, Loader2 } from "lucide-react"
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
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { userApi, packageApi, type User, type Package } from "@/lib/api"

export default function OwnerDashboardPage() {
  const [users, setUsers] = React.useState<User[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null)

  const [packages, setPackages] = React.useState<Package[]>([])

  const [createForm, setCreateForm] = React.useState({
    email: "",
    password: "",
    name: "",
    role: "user",
    package_id: "",
  })

  const [editForm, setEditForm] = React.useState({
    name: "",
    role: "",
    package_id: "",
  })

  React.useEffect(() => {
    fetchUsers()
    fetchPackages()
  }, [])

  const fetchPackages = async () => {
    const response = await packageApi.list()
    if (response.data) {
      setPackages(response.data.filter(p => p.isActive))
    }
  }

  const fetchUsers = async () => {
    setIsLoading(true)
    const response = await userApi.list()
    if (response.data) {
      setUsers(response.data)
    } else if (response.error) {
      toast.error(response.error)
    }
    setIsLoading(false)
  }

  const handleCreate = async () => {
    if (!createForm.email || !createForm.password || !createForm.name) {
      toast.error("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)
    const response = await userApi.create(createForm)
    setIsSubmitting(false)

    if (response.data) {
      setUsers([response.data, ...users])
      setIsCreateOpen(false)
      setCreateForm({ email: "", password: "", name: "", role: "user", package_id: "" })
      toast.success("User created successfully")
    } else {
      toast.error(response.error || "Failed to create user")
    }
  }

  const handleEdit = async () => {
    if (!selectedUser) return

    setIsSubmitting(true)
    const response = await userApi.update(selectedUser.id, editForm)
    setIsSubmitting(false)

    if (response.data) {
      setUsers(users.map(u => u.id === selectedUser.id ? response.data! : u))
      setIsEditOpen(false)
      setSelectedUser(null)
      toast.success("User updated successfully")
    } else {
      toast.error(response.error || "Failed to update user")
    }
  }

  const handleDelete = async (user: User) => {
    if (!confirm(`Are you sure you want to delete ${user.name}?`)) return

    const response = await userApi.delete(user.id)
    if (!response.error) {
      setUsers(users.filter(u => u.id !== user.id))
      toast.success("User deleted successfully")
    } else {
      toast.error(response.error || "Failed to delete user")
    }
  }

  const openEditDialog = (user: User) => {
    setSelectedUser(user)
    setEditForm({ name: user.name, role: user.role, package_id: user.package_id || "" })
    setIsEditOpen(true)
  }

  const getPackageName = (packageId: string) => {
    const pkg = packages.find(p => p.id === packageId)
    return pkg?.name || "-"
  }

  const formatExpiryDate = (expiresAt: string | null) => {
    if (!expiresAt) return "-"
    const date = new Date(expiresAt)
    const now = new Date()
    const isExpired = date < now
    return (
      <span className={isExpired ? "text-destructive" : ""}>
        {date.toLocaleDateString()} {isExpired && "(Expired)"}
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
              <BreadcrumbPage>Owner Dashboard</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">User Management</h2>
            <p className="text-muted-foreground">
              Manage users who can access your workspace
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New User</DialogTitle>
                <DialogDescription>
                  Add a new user to your workspace. They will be able to login with these credentials.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Name *</Label>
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
                    onValueChange={(value) => setCreateForm({ ...createForm, role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">User</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {createForm.role === "owner"
                      ? "Owner จะได้ Workspace ใหม่แยกต่างหาก พร้อมสาขาและข้อมูลของตัวเอง"
                      : "Users can only access Inbox."}
                  </p>
                </div>
                {createForm.role === "user" && (
                  <div className="grid gap-2">
                    <Label>Package</Label>
                    <Select
                      value={createForm.package_id}
                      onValueChange={(value) => setCreateForm({ ...createForm, package_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select package" />
                      </SelectTrigger>
                      <SelectContent>
                        {packages.map((pkg) => (
                          <SelectItem key={pkg.id} value={pkg.id}>
                            {pkg.name} ({pkg.durationDays} days)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {createForm.package_id && (
                      <div className="text-xs text-muted-foreground space-y-1 mt-2 p-3 bg-muted rounded-md">
                        {(() => {
                          const pkg = packages.find(p => p.id === createForm.package_id)
                          if (!pkg) return null
                          return (
                            <>
                              <p className="font-medium">Package Limits:</p>
                              <p>• LINE: {pkg.maxLineAccounts} accounts</p>
                              <p>• WhatsApp: {pkg.maxWhatsappAccounts} accounts</p>
                              <p>• Facebook: {pkg.maxFacebookPages} pages</p>
                              <p>• Telegram: {pkg.maxTelegramAccounts} accounts</p>
                              <p>• Instagram: {pkg.maxInstagramAccounts} accounts</p>
                              <p className="mt-2">Duration: {pkg.durationDays} days from creation</p>
                            </>
                          )
                        })()}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create User
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Users</CardTitle>
            <CardDescription>
              All users in your workspace
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : users.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <UserCog className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No users found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === "owner" ? "default" : "secondary"}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>{getPackageName(user.package_id)}</TableCell>
                      <TableCell>{formatExpiryDate(user.package_expires_at)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(user)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(user)}
                          >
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
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                Update user information
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-role">Role</Label>
                <Select
                  value={editForm.role}
                  onValueChange={(value) => setEditForm({ ...editForm, role: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="owner">Owner</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {editForm.role === "user" && (
                <div className="grid gap-2">
                  <Label>Package</Label>
                  <Select
                    value={editForm.package_id}
                    onValueChange={(value) => setEditForm({ ...editForm, package_id: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select package" />
                    </SelectTrigger>
                    <SelectContent>
                      {packages.map((pkg) => (
                        <SelectItem key={pkg.id} value={pkg.id}>
                          {pkg.name} ({pkg.durationDays} days)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editForm.package_id && (
                    <div className="text-xs text-muted-foreground space-y-1 mt-2 p-3 bg-muted rounded-md">
                      {(() => {
                        const pkg = packages.find(p => p.id === editForm.package_id)
                        if (!pkg) return null
                        return (
                          <>
                            <p className="font-medium">Package Limits:</p>
                            <p>• LINE: {pkg.maxLineAccounts} accounts</p>
                            <p>• WhatsApp: {pkg.maxWhatsappAccounts} accounts</p>
                            <p>• Facebook: {pkg.maxFacebookPages} pages</p>
                            <p>• Telegram: {pkg.maxTelegramAccounts} accounts</p>
                            <p>• Instagram: {pkg.maxInstagramAccounts} accounts</p>
                            <p className="mt-2">Duration: {pkg.durationDays} days</p>
                          </>
                        )
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleEdit} disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
