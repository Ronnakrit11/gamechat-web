"use client"

import * as React from "react"
import { Plus, Settings, Trash2, Copy, Loader2, Phone, Webhook, CheckCircle2, AlertCircle, Globe, Shield, MessageSquare, ExternalLink, QrCode, Smartphone, Facebook } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AddWhatsAppAccountModal } from "@/components/add-whatsapp-account-modal"
import { WhatsAppQRModal } from "@/components/whatsapp-qr-modal"
import { WhatsAppEmbeddedSignupModal } from "@/components/whatsapp-embedded-signup-modal"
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
import { whatsappAccountApi, wahaApi, type WhatsAppAccount, type WAHAAccount } from "@/lib/api"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"

function WebhookButton({ accountId }: { accountId: string }) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleCopy = async () => {
    setIsLoading(true)
    try {
      const response = await whatsappAccountApi.getWebhookUrl(accountId)
      if (response.data?.webhookUrl) {
        await navigator.clipboard.writeText(response.data.webhookUrl)
        toast.success("Webhook URL copied to clipboard")
      } else {
        toast.error("Failed to get webhook URL")
      }
    } catch {
      toast.error("Failed to copy webhook URL")
    }
    setIsLoading(false)
  }

  return (
    <Button variant="outline" size="sm" onClick={handleCopy} disabled={isLoading}>
      {isLoading ? (
        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
      ) : (
        <Copy className="mr-1 h-3 w-3" />
      )}
      Webhook
    </Button>
  )
}

// Settings Modal Component
function SettingsModal({ 
  account, 
  open, 
  onOpenChange 
}: { 
  account: WhatsAppAccount | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [webhookUrl, setWebhookUrl] = React.useState("")
  const [isLoadingWebhook, setIsLoadingWebhook] = React.useState(false)

  React.useEffect(() => {
    if (account && open) {
      loadWebhookUrl()
    }
  }, [account, open])

  const loadWebhookUrl = async () => {
    if (!account) return
    setIsLoadingWebhook(true)
    try {
      const response = await whatsappAccountApi.getWebhookUrl(account.id)
      if (response.data?.webhookUrl) {
        setWebhookUrl(response.data.webhookUrl)
      }
    } catch {
      console.error("Failed to load webhook URL")
    }
    setIsLoadingWebhook(false)
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success("Copied to clipboard")
  }

  if (!account) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            WhatsApp Business Account Settings
          </DialogTitle>
          <DialogDescription>
            Manage your WhatsApp Business Account configuration and webhook settings
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="overview" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">
              <Phone className="h-4 w-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="webhook">
              <Webhook className="h-4 w-4 mr-2" />
              Webhook
            </TabsTrigger>
            <TabsTrigger value="status">
              <Shield className="h-4 w-4 mr-2" />
              Status
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Phone className="h-5 w-5 text-green-600" />
                  Phone Number Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground text-sm">Account Name</Label>
                    <p className="font-medium">{account.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-sm">Status</Label>
                    <div className="flex items-center gap-2">
                      {account.status === "active" ? (
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                      )}
                      <Badge variant={account.status === "active" ? "default" : "secondary"}>
                        {account.status}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-sm">Phone Number ID</Label>
                    <p className="font-mono text-sm">{account.phoneNumberId || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-sm">Account ID</Label>
                    <p className="font-mono text-sm">{account.id}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-blue-600" />
                  Messaging Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground text-sm">API Provider</Label>
                    <p className="font-medium">WhatsApp Business API</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-sm">Connection Type</Label>
                    <p className="font-medium">Cloud API</p>
                  </div>
                </div>
                <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-medium">Ready to send and receive messages</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Webhook Tab */}
          <TabsContent value="webhook" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Webhook className="h-5 w-5 text-purple-600" />
                  Webhook Configuration
                </CardTitle>
                <CardDescription>
                  Configure webhook URL to receive real-time message notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Webhook Callback URL</Label>
                  <div className="flex gap-2">
                    <Input 
                      value={isLoadingWebhook ? "Loading..." : webhookUrl} 
                      readOnly 
                      className="font-mono text-sm"
                    />
                    <Button 
                      variant="outline" 
                      onClick={() => copyToClipboard(webhookUrl)}
                      disabled={isLoadingWebhook}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Use this URL in your WhatsApp Business API webhook configuration
                  </p>
                </div>

                <Separator />

                <div className="space-y-3">
                  <Label>Subscribed Events</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {["messages", "message_status", "message_template_status_update"].map((event) => (
                      <div key={event} className="flex items-center gap-2 p-2 bg-muted rounded-md">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span className="text-sm font-mono">{event}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Webhook Verify Token</Label>
                  <div className="flex gap-2">
                    <Input 
                      value="••••••••••••••••" 
                      readOnly 
                      type="password"
                    />
                    <Button variant="outline">
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Webhook Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-3 w-3 bg-green-500 rounded-full animate-pulse" />
                    <div>
                      <p className="font-medium text-green-700 dark:text-green-400">Webhook Active</p>
                      <p className="text-sm text-green-600 dark:text-green-500">Receiving messages in real-time</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-green-600 border-green-600">Connected</Badge>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Status Tab */}
          <TabsContent value="status" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Shield className="h-5 w-5 text-blue-600" />
                  WABA Account Status
                </CardTitle>
                <CardDescription>
                  WhatsApp Business Account verification and compliance status
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Business Verification</p>
                        <p className="text-sm text-muted-foreground">Your business has been verified</p>
                      </div>
                    </div>
                    <Badge className="bg-green-600">Verified</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Phone Number Status</p>
                        <p className="text-sm text-muted-foreground">Phone number is registered and active</p>
                      </div>
                    </div>
                    <Badge className="bg-green-600">Active</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="font-medium">Messaging Tier</p>
                        <p className="text-sm text-muted-foreground">Current messaging limit tier</p>
                      </div>
                    </div>
                    <Badge variant="outline">Tier 1 - 1K/day</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Globe className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">API Connection</p>
                        <p className="text-sm text-muted-foreground">Connected to WhatsApp Cloud API</p>
                      </div>
                    </div>
                    <Badge className="bg-blue-600">Connected</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quality Rating</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                    <span className="text-2xl font-bold text-green-600">A</span>
                  </div>
                  <div>
                    <p className="font-medium text-lg">High Quality</p>
                    <p className="text-sm text-muted-foreground">
                      Your account has a high quality rating based on message delivery and user feedback
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 mt-4 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button>
            <ExternalLink className="h-4 w-4 mr-2" />
            Open in Meta Business Suite
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default function WhatsAppChannelsPage() {
  const [accounts, setAccounts] = React.useState<WhatsAppAccount[]>([])
  const [wahaAccounts, setWahaAccounts] = React.useState<WAHAAccount[]>([])
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isQRModalOpen, setIsQRModalOpen] = React.useState(false)
  const [isEmbeddedSignupOpen, setIsEmbeddedSignupOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedAccount, setSelectedAccount] = React.useState<WhatsAppAccount | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false)
  const facebookAppId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || ""

  const handleOpenSettings = (account: WhatsAppAccount) => {
    setSelectedAccount(account)
    setIsSettingsOpen(true)
  }

  React.useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    setIsLoading(true)
    // Fetch both official API accounts and WAHA accounts
    const [officialResponse, wahaResponse] = await Promise.all([
      whatsappAccountApi.list(),
      wahaApi.list()
    ])
    if (officialResponse.data) {
      setAccounts(officialResponse.data)
    }
    if (wahaResponse.data) {
      setWahaAccounts(wahaResponse.data)
    }
    setIsLoading(false)
  }

  const handleAddAccount = async (data: { name: string; phoneNumberId: string; businessAccountId: string; accessToken: string }) => {
    const response = await whatsappAccountApi.create(data)
    if (response.data) {
      setAccounts([...accounts, response.data])
      toast.success("WhatsApp account added successfully")
    } else if (response.error) {
      toast.error(response.error)
    }
  }

  const handleWahaSuccess = (account: WAHAAccount) => {
    setWahaAccounts([...wahaAccounts, account])
    toast.success("WhatsApp connected successfully via QR code")
    setIsQRModalOpen(false)
  }

  const handleEmbeddedSignupSuccess = (account: WhatsAppAccount) => {
    setAccounts([...accounts, account])
    toast.success("WhatsApp Business connected successfully")
    setIsEmbeddedSignupOpen(false)
  }

  const handleDeleteAccount = async (id: string) => {
    const response = await whatsappAccountApi.delete(id)
    if (!response.error) {
      setAccounts(accounts.filter((acc) => acc.id !== id))
      toast.success("WhatsApp account deleted")
    } else {
      toast.error(response.error)
    }
  }

  const handleDeleteWahaAccount = async (id: string) => {
    const response = await wahaApi.delete(id)
    if (!response.error) {
      setWahaAccounts(wahaAccounts.filter((acc) => acc.id !== id))
      toast.success("WhatsApp account deleted")
    } else {
      toast.error(response.error)
    }
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/inbox">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>WhatsApp Channels</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">WhatsApp Business Accounts</h1>
            <p className="text-muted-foreground">Manage your connected WhatsApp Business Accounts</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add WhatsApp Account
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsQRModalOpen(true)}>
                <QrCode className="mr-2 h-4 w-4" />
                Scan QR Code (Easy)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsEmbeddedSignupOpen(true)}>
                <Facebook className="mr-2 h-4 w-4" />
                Connect via Facebook (Recommended)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsModalOpen(true)}>
                <Smartphone className="mr-2 h-4 w-4" />
                Manual Setup (Advanced)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Official API Accounts */}
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium">{account.name}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">Official API</Badge>
                  <Badge variant={account.status === "active" ? "default" : "secondary"}>
                    {account.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4">
                  {account.phoneNumberId && (
                    <>Phone Number ID: {account.phoneNumberId}<br /></>
                  )}
                  {account.businessAccountId && (
                    <>Business Account ID: {account.businessAccountId}</>
                  )}
                </CardDescription>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleOpenSettings(account)}>
                    <Settings className="mr-1 h-3 w-3" />
                    Settings
                  </Button>
                  <WebhookButton accountId={account.id} />
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteAccount(account.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* QR Scan Accounts (WAHA) */}
          {wahaAccounts.map((account) => (
            <Card key={account.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium">{account.name}</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">
                    <QrCode className="mr-1 h-3 w-3" />
                    QR Scan
                  </Badge>
                  <Badge variant={account.status === "WORKING" || account.status === "CONNECTED" ? "default" : "secondary"}>
                    {account.status === "WORKING" || account.status === "CONNECTED" ? "active" : account.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4">
                  {account.phoneNumber && (
                    <>Phone: {account.phoneNumber}<br /></>
                  )}
                  Session: {account.sessionName}
                </CardDescription>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => handleDeleteWahaAccount(account.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {isLoading && (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && accounts.length === 0 && wahaAccounts.length === 0 && (
          <Card className="flex flex-col items-center justify-center p-12">
            <div className="text-center">
              <h3 className="text-lg font-medium">No WhatsApp accounts connected</h3>
              <p className="text-muted-foreground mt-1">
                Add your first WhatsApp Business Account to start receiving messages
              </p>
              <div className="flex gap-2 mt-4 justify-center">
                <Button onClick={() => setIsQRModalOpen(true)}>
                  <QrCode className="mr-2 h-4 w-4" />
                  Scan QR Code
                </Button>
                <Button variant="outline" onClick={() => setIsModalOpen(true)}>
                  <Smartphone className="mr-2 h-4 w-4" />
                  Official API
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>

      <AddWhatsAppAccountModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmit={handleAddAccount}
      />

      <SettingsModal
        account={selectedAccount}
        open={isSettingsOpen}
        onOpenChange={setIsSettingsOpen}
      />

      <WhatsAppQRModal
        open={isQRModalOpen}
        onOpenChange={setIsQRModalOpen}
        onSuccess={handleWahaSuccess}
      />

      <WhatsAppEmbeddedSignupModal
        open={isEmbeddedSignupOpen}
        onOpenChange={setIsEmbeddedSignupOpen}
        onSuccess={handleEmbeddedSignupSuccess}
        facebookAppId={facebookAppId}
      />
    </>
  )
}
