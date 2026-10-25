"use client"

import * as React from "react"
import { Plus, Trash2, Copy, Loader2, ExternalLink, Store } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { tiktokShopApi, type TikTokShopAccount } from "@/lib/api"
import { toast } from "sonner"
import { AddTikTokShopAccountModal } from "@/components/add-tiktokshop-account-modal"

function WebhookButton({ accountId }: { accountId: string }) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleCopy = async () => {
    setIsLoading(true)
    try {
      const response = await tiktokShopApi.getWebhookUrl(accountId)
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

function ConnectButton({ account, onConnected }: { account: TikTokShopAccount; onConnected: () => void }) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleConnect = async () => {
    setIsLoading(true)
    try {
      const response = await tiktokShopApi.getAuthUrl(account.id)
      if (response.data?.authUrl) {
        window.location.href = response.data.authUrl
      } else {
        toast.error("Failed to get authorization URL")
      }
    } catch {
      toast.error("Failed to start authorization")
    }
    setIsLoading(false)
  }

  if (account.status === "active") {
    return (
      <Badge variant="default" className="bg-green-500">
        <Store className="mr-1 h-3 w-3" />
        Connected
      </Badge>
    )
  }

  return (
    <Button variant="default" size="sm" onClick={handleConnect} disabled={isLoading}>
      {isLoading ? (
        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
      ) : (
        <ExternalLink className="mr-1 h-3 w-3" />
      )}
      Connect TikTok
    </Button>
  )
}

export default function TikTokShopChannelsPage() {
  const [accounts, setAccounts] = React.useState<TikTokShopAccount[]>([])
  const [platformConfigured, setPlatformConfigured] = React.useState(false)
  const [isConnecting, setIsConnecting] = React.useState(false)
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    fetchAccounts()
    
    // Check for OAuth callback result
    const urlParams = new URLSearchParams(window.location.search)
    const success = urlParams.get("success")
    const error = urlParams.get("error")
    const shop = urlParams.get("shop")
    
    if (success === "true") {
      toast.success(`TikTok Shop connected successfully${shop ? `: ${shop}` : ""}`)
      window.history.replaceState({}, "", window.location.pathname)
    } else if (error) {
      toast.error(`Failed to connect: ${error.replace(/_/g, " ")}`)
      window.history.replaceState({}, "", window.location.pathname)
    }
  }, [])

  React.useEffect(() => {
    tiktokShopApi.getConfig().then((res) => setPlatformConfigured(!!res.data?.platformConfigured))
  }, [])

  // Sellers just log in to TikTok Shop Seller Center and approve our app: no App Key/Secret needed.
  const handleOneClickConnect = async () => {
    setIsConnecting(true)
    const res = await tiktokShopApi.connect()
    if (res.data?.authUrl) {
      window.location.href = res.data.authUrl
      return
    }
    toast.error(res.error || "Failed to start TikTok Shop connection")
    setIsConnecting(false)
  }

  const openAddFlow = () => (platformConfigured ? handleOneClickConnect() : setIsModalOpen(true))

  const fetchAccounts = async () => {
    setIsLoading(true)
    const response = await tiktokShopApi.list()
    if (response.data) {
      setAccounts(response.data)
    } else if (response.error) {
      toast.error("Failed to load TikTok Shop accounts")
    }
    setIsLoading(false)
  }

  const handleAddAccount = async (data: { name: string; appKey: string; appSecret: string }): Promise<TikTokShopAccount | null> => {
    const response = await tiktokShopApi.create(data)
    if (response.data) {
      setAccounts([...accounts, response.data])
      toast.success("TikTok Shop account added successfully")
      return response.data
    }
    if (response.error) {
      toast.error(response.error)
    }
    return null
  }

  const handleDeleteAccount = async (id: string) => {
    const response = await tiktokShopApi.delete(id)
    if (!response.error) {
      setAccounts(accounts.filter((acc) => acc.id !== id))
      toast.success("TikTok Shop account deleted")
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
              <BreadcrumbPage>TikTok Shop</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">TikTok Shop Accounts</h1>
            <p className="text-muted-foreground">Manage your connected TikTok Shop accounts for customer messaging</p>
          </div>
          <Button onClick={openAddFlow}>
            {isConnecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            {platformConfigured ? "Connect TikTok Shop" : "Add TikTok Shop"}
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {accounts.map((account) => (
            <Card key={account.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium">{account.name}</CardTitle>
                <Badge variant={account.status === "active" ? "default" : account.status === "pending" ? "secondary" : "outline"}>
                  {account.status}
                </Badge>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4">
                  {account.shopName && (
                    <>
                      Shop: {account.shopName}
                      <br />
                    </>
                  )}
                  {account.shopId && (
                    <>
                      Shop ID: {account.shopId}
                      <br />
                    </>
                  )}
                  Added: {new Date(account.createdAt).toLocaleDateString()}
                </CardDescription>
                <div className="flex gap-2 flex-wrap">
                  <ConnectButton account={account} onConnected={fetchAccounts} />
                  {account.status === "active" && (
                    <WebhookButton accountId={account.id} />
                  )}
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
        </div>

        {isLoading && (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && accounts.length === 0 && (
          <Card className="flex flex-col items-center justify-center p-12">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Store className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium">No TikTok Shop accounts connected</h3>
              <p className="text-muted-foreground mt-1">
                Log in with your TikTok Shop Seller Center account and approve access to start receiving customer messages
              </p>
              <Button className="mt-4" onClick={openAddFlow}>
                <Plus className="mr-2 h-4 w-4" />
                {platformConfigured ? "Connect TikTok Shop" : "Add TikTok Shop"}
              </Button>
            </div>
          </Card>
        )}
      </div>

      <AddTikTokShopAccountModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmit={handleAddAccount}
      />
    </>
  )
}
