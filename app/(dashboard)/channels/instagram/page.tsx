"use client"

import * as React from "react"
import { Plus, Trash2, Settings, Copy, Check, Instagram } from "lucide-react"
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
import { instagramAccountApi, type InstagramAccount } from "@/lib/api"

export default function InstagramChannelsPage() {
  const [accounts, setAccounts] = React.useState<InstagramAccount[]>([])
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedAccount, setSelectedAccount] = React.useState<InstagramAccount | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false)
  const [copiedId, setCopiedId] = React.useState<string | null>(null)

  const [formData, setFormData] = React.useState({
    name: "",
    instagramAccountId: "",
    username: "",
    accessToken: "",
  })

  React.useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    setIsLoading(true)
    const response = await instagramAccountApi.list()
    if (response.data) {
      setAccounts(response.data)
    }
    setIsLoading(false)
  }

  const handleCreateAccount = async () => {
    if (!formData.name || !formData.instagramAccountId || !formData.accessToken) {
      toast.error("Please fill in all required fields")
      return
    }

    const response = await instagramAccountApi.create(formData)
    if (!response.error && response.data) {
      setAccounts([...accounts, response.data])
      setIsModalOpen(false)
      setFormData({ name: "", instagramAccountId: "", username: "", accessToken: "" })
      toast.success("Instagram account connected successfully")
    } else {
      toast.error(response.error || "Failed to connect account")
    }
  }

  const handleDeleteAccount = async (id: string) => {
    const response = await instagramAccountApi.delete(id)
    if (!response.error) {
      setAccounts(accounts.filter((acc) => acc.id !== id))
      toast.success("Instagram account deleted")
    } else {
      toast.error(response.error)
    }
  }

  const copyWebhookUrl = async (account: InstagramAccount) => {
    const response = await instagramAccountApi.getWebhookUrl(account.id)
    if (response.data?.webhookUrl) {
      navigator.clipboard.writeText(response.data.webhookUrl)
      setCopiedId(account.id)
      setTimeout(() => setCopiedId(null), 2000)
      toast.success("Webhook URL copied to clipboard")
    }
  }

  const handleLoginWithInstagram = async () => {
    const response = await instagramAccountApi.getOAuthUrl()
    if (response.data?.authUrl) {
      window.location.href = response.data.authUrl
    } else {
      toast.error("Failed to get authorization URL")
    }
  }

  return (
    <>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/channels">Channels</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Instagram</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Instagram Accounts</h2>
            <p className="text-muted-foreground">
              Connect and manage your Instagram Business accounts
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleLoginWithInstagram} className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600">
              <Instagram className="mr-2 h-4 w-4" />
              Login with Instagram
            </Button>
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Manually
                </Button>
              </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Connect Instagram Account</DialogTitle>
                <DialogDescription>
                  Enter your Instagram Business account details to connect.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">Display Name *</Label>
                  <Input
                    id="name"
                    placeholder="My Instagram Account"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="instagramAccountId">Instagram Account ID *</Label>
                  <Input
                    id="instagramAccountId"
                    placeholder="17841400000000000"
                    value={formData.instagramAccountId}
                    onChange={(e) => setFormData({ ...formData, instagramAccountId: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Find this in your Facebook Business Suite or Graph API Explorer
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    placeholder="@yourusername"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="accessToken">Access Token *</Label>
                  <Input
                    id="accessToken"
                    type="password"
                    placeholder="Your access token"
                    value={formData.accessToken}
                    onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">
                    Requires instagram_business_basic and instagram_business_manage_messages permissions
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateAccount}>Connect</Button>
              </DialogFooter>
            </DialogContent>
            </Dialog>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : accounts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Instagram className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Instagram accounts connected</h3>
              <p className="text-muted-foreground text-center mb-4">
                Connect your Instagram Business account to start receiving messages
              </p>
              <Button onClick={() => setIsModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Account
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Card key={account.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {account.name}
                  </CardTitle>
                  <Badge variant={account.status === "active" ? "default" : "secondary"}>
                    {account.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <div className="text-xs text-muted-foreground mb-4">
                    <p>@{account.username || "N/A"}</p>
                    <p className="font-mono mt-1">ID: {account.instagramAccountId}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyWebhookUrl(account)}
                    >
                      {copiedId === account.id ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedAccount(account)
                        setIsSettingsOpen(true)
                      }}
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm("Are you sure you want to delete this account?")) {
                          handleDeleteAccount(account.id)
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Settings Dialog */}
        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Account Settings</DialogTitle>
              <DialogDescription>
                Configure your Instagram account settings
              </DialogDescription>
            </DialogHeader>
            {selectedAccount && (
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Display Name</Label>
                  <Input defaultValue={selectedAccount.name} />
                </div>
                <div className="grid gap-2">
                  <Label>Webhook URL</Label>
                  <div className="flex gap-2">
                    <Input
                      readOnly
                      value={`https://adamchat-api-production.up.railway.app/webhook/instagram/${selectedAccount.instagramAccountId}`}
                    />
                    <Button
                      variant="outline"
                      onClick={() => copyWebhookUrl(selectedAccount)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Add this URL in your Meta App webhook settings
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
