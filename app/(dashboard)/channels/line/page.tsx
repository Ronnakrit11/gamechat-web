"use client"

import * as React from "react"
import { Plus, Settings, Trash2, Copy, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AddLineAccountModal } from "@/components/add-line-account-modal"
import { QuickReplySettingsModal } from "@/components/quick-reply-settings-modal"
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
import { lineAccountApi, type LineAccount } from "@/lib/api"
import { toast } from "sonner"

function WebhookButton({ accountId }: { accountId: string }) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleCopy = async () => {
    setIsLoading(true)
    try {
      const response = await lineAccountApi.getWebhookUrl(accountId)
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

export default function LineChannelsPage() {
  const [accounts, setAccounts] = React.useState<LineAccount[]>([])
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [quickReplyModalOpen, setQuickReplyModalOpen] = React.useState(false)
  const [selectedAccount, setSelectedAccount] = React.useState<LineAccount | null>(null)

  // Fetch accounts on mount
  React.useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    setIsLoading(true)
    const response = await lineAccountApi.list()
    if (response.data) {
      setAccounts(response.data)
    } else if (response.error) {
      toast.error("Failed to load LINE accounts")
    }
    setIsLoading(false)
  }

  const handleAddAccount = async (data: { name: string; channelId: string; channelSecret: string; accessToken: string }) => {
    const response = await lineAccountApi.create(data)
    if (response.data) {
      setAccounts([...accounts, response.data])
      toast.success("LINE account added successfully")
    } else if (response.error) {
      toast.error(response.error)
    }
  }

  const handleDeleteAccount = async (id: string) => {
    const response = await lineAccountApi.delete(id)
    if (!response.error) {
      setAccounts(accounts.filter((acc) => acc.id !== id))
      toast.success("LINE account deleted")
    } else {
      toast.error(response.error)
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-background">
      <header className="bg-background flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/inbox">Dashboard</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>LINE Channels</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex flex-col gap-6 max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">LINE OA Accounts</h1>
              <p className="text-muted-foreground">Manage your connected LINE Official Accounts</p>
            </div>
            <Button onClick={() => setIsModalOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add LINE Account
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Card key={account.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-lg font-medium">{account.name}</CardTitle>
                  <Badge variant={account.status === "active" ? "default" : "secondary"}>
                    {account.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <CardDescription className="mb-4">
                    Channel ID: {account.channelId}
                    <br />
                    Added: {account.createdAt}
                  </CardDescription>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSelectedAccount(account)
                        setQuickReplyModalOpen(true)
                      }}
                    >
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
          </div>

          {isLoading && (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          )}

          {!isLoading && accounts.length === 0 && (
            <Card className="flex flex-col items-center justify-center p-12">
              <div className="text-center">
                <h3 className="text-lg font-medium">No LINE accounts connected</h3>
                <p className="text-muted-foreground mt-1">
                  Add your first LINE Official Account to start receiving messages
                </p>
                <Button className="mt-4" onClick={() => setIsModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add LINE Account
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <AddLineAccountModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmit={handleAddAccount}
      />

      {selectedAccount && (
        <QuickReplySettingsModal
          open={quickReplyModalOpen}
          onOpenChange={setQuickReplyModalOpen}
          lineAccountId={selectedAccount.id}
          lineAccountName={selectedAccount.name}
        />
      )}
    </div>
  )
}
