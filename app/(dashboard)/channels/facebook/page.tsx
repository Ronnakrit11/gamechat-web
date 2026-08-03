"use client"

import * as React from "react"
import { Plus, Settings, Trash2, Copy, Loader2, Facebook, Menu } from "lucide-react"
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
import { Switch } from "@/components/ui/switch"
import { facebookPageApi, type FacebookPage } from "@/lib/api"
import { toast } from "sonner"
import { AddFacebookPageModal } from "@/components/add-facebook-page-modal"
import { FacebookPersistentMenuModal } from "@/components/facebook-persistent-menu-modal"

function WebhookButton({ pageId }: { pageId: string }) {
  const [isLoading, setIsLoading] = React.useState(false)

  const handleCopy = async () => {
    setIsLoading(true)
    try {
      const response = await facebookPageApi.getWebhookUrl(pageId)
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

export default function FacebookChannelsPage() {
  const [pages, setPages] = React.useState<FacebookPage[]>([])
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isConnecting, setIsConnecting] = React.useState(false)
  const [menuPage, setMenuPage] = React.useState<FacebookPage | null>(null)
  const [menuEnabledMap, setMenuEnabledMap] = React.useState<Record<string, boolean>>({})

  React.useEffect(() => {
    fetchPages()
  }, [])

  const fetchPages = async () => {
    setIsLoading(true)
    const response = await facebookPageApi.list()
    if (response.data) {
      setPages(response.data)
      // Load persistent menu enabled status for each page (best-effort, parallel)
      const enabledMap: Record<string, boolean> = {}
      await Promise.all(
        response.data.map(async (p) => {
          try {
            const r = await facebookPageApi.getPersistentMenu(p.id)
            if (r.data) enabledMap[p.id] = r.data.enabled
          } catch {
            // ignore
          }
        })
      )
      setMenuEnabledMap(enabledMap)
    } else if (response.error) {
      toast.error("Failed to load Facebook pages")
    }
    setIsLoading(false)
  }

  const handleAddPage = async (data: { name: string; pageId: string; pageName: string; pageAccessToken: string }) => {
    const response = await facebookPageApi.create(data)
    if (response.data) {
      setPages([...pages, response.data])
      toast.success("Facebook page added successfully")
    } else if (response.error) {
      toast.error(response.error)
    }
  }

  const handleDeletePage = async (id: string) => {
    const response = await facebookPageApi.delete(id)
    if (!response.error) {
      setPages(pages.filter((page) => page.id !== id))
      toast.success("Facebook page deleted")
    } else {
      toast.error(response.error)
    }
  }

  const handleConnectWithFacebook = async () => {
    setIsConnecting(true)
    try {
      const response = await facebookPageApi.getOAuthUrl()
      if (response.data?.authUrl) {
        window.location.href = response.data.authUrl
      } else {
        toast.error("Failed to get OAuth URL")
      }
    } catch {
      toast.error("Failed to connect with Facebook")
    }
    setIsConnecting(false)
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
              <BreadcrumbPage>Facebook Messenger</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="flex flex-col gap-6 max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">Facebook Pages</h1>
              <p className="text-muted-foreground">Manage your connected Facebook Pages for Messenger</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleConnectWithFacebook} disabled={isConnecting} className="flex-1 sm:flex-none">
                {isConnecting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Facebook className="mr-2 h-4 w-4" />
                )}
                Connect with Facebook
              </Button>
              <Button variant="outline" onClick={() => setIsModalOpen(true)} className="flex-1 sm:flex-none">
                <Plus className="mr-2 h-4 w-4" />
                Add Manually
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pages.map((page) => (
              <Card key={page.id}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-lg font-medium flex items-center gap-2">
                    <Facebook className="h-5 w-5 text-blue-600" />
                    {page.name}
                  </CardTitle>
                  <Badge variant={page.status === "active" ? "default" : "secondary"}>
                    {page.status}
                  </Badge>
                </CardHeader>
                <CardContent>
                  <CardDescription className="mb-4">
                    {page.pageName && (
                      <>Page: {page.pageName}<br /></>
                    )}
                    Page ID: {page.pageId}
                  </CardDescription>
                  <div className="flex items-center justify-between rounded-md border p-2 mb-3">
                    <div className="flex items-center gap-2">
                      <Menu className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">Persistent Menu</span>
                    </div>
                    <Switch
                      checked={!!menuEnabledMap[page.id]}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setMenuPage(page)
                        } else {
                          // Toggle off: call API to disable
                          setMenuEnabledMap((m) => ({ ...m, [page.id]: false }))
                          facebookPageApi
                            .setPersistentMenu(page.id, { enabled: false, items: [] })
                            .then((r) => {
                              if (r.error) {
                                toast.error(r.error)
                                setMenuEnabledMap((m) => ({ ...m, [page.id]: true }))
                              } else {
                                toast.success("Persistent menu disabled")
                              }
                            })
                            .catch(() => {
                              toast.error("Failed to disable persistent menu")
                              setMenuEnabledMap((m) => ({ ...m, [page.id]: true }))
                            })
                        }
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setMenuPage(page)}
                    >
                      <Menu className="mr-1 h-3 w-3" />
                      Menu Settings
                    </Button>
                    <WebhookButton pageId={page.id} />
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive flex-none"
                      onClick={() => handleDeletePage(page.id)}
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

          {!isLoading && pages.length === 0 && (
            <Card className="flex flex-col items-center justify-center p-12 text-center">
              <Facebook className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium">No Facebook pages connected</h3>
              <p className="text-muted-foreground mt-1">
                Add your first Facebook Page to start receiving Messenger messages
              </p>
              <Button className="mt-4" onClick={() => setIsModalOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Facebook Page
              </Button>
            </Card>
          )}
        </div>
      </div>

      <AddFacebookPageModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSubmit={handleAddPage}
      />

      {menuPage && (
        <FacebookPersistentMenuModal
          open={!!menuPage}
          onOpenChange={(open) => {
            if (!open) {
              setMenuPage(null)
              // Refresh enabled status after closing
              facebookPageApi.getPersistentMenu(menuPage.id).then((r) => {
                const data = r.data
                if (data) {
                  setMenuEnabledMap((m) => ({ ...m, [menuPage.id]: data.enabled }))
                }
              }).catch(() => {})
            }
          }}
          pageId={menuPage.id}
          pageName={menuPage.name}
        />
      )}
    </div>
  )
}
