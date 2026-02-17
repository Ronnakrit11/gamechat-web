"use client"

import * as React from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Loader2, Facebook, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
import { facebookPageApi, type FacebookPageOption } from "@/lib/api"
import { toast } from "sonner"

export default function SelectFacebookPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [pages, setPages] = React.useState<FacebookPageOption[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [connectingPageId, setConnectingPageId] = React.useState<string | null>(null)

  const token = searchParams.get("token")

  React.useEffect(() => {
    if (token) {
      fetchPages()
    } else {
      toast.error("No token provided")
      router.push("/channels/facebook")
    }
  }, [token])

  const fetchPages = async () => {
    if (!token) return
    setIsLoading(true)
    const response = await facebookPageApi.listAvailablePages(token)
    if (response.data) {
      setPages(response.data)
    } else if (response.error) {
      toast.error("Failed to load Facebook pages")
      router.push("/channels/facebook")
    }
    setIsLoading(false)
  }

  const handleConnectPage = async (page: FacebookPageOption) => {
    setConnectingPageId(page.id)
    try {
      const response = await facebookPageApi.connectPage({
        pageId: page.id,
        pageName: page.name,
        pageAccessToken: page.access_token,
      })
      if (response.data) {
        toast.success(`Connected ${page.name} successfully!`)
        router.push("/channels/facebook")
      } else if (response.error) {
        toast.error(response.error)
      }
    } catch {
      toast.error("Failed to connect page")
    }
    setConnectingPageId(null)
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
              <BreadcrumbLink href="/channels/facebook">Facebook Messenger</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>Select Page</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div>
          <h1 className="text-2xl font-bold">Select a Facebook Page</h1>
          <p className="text-muted-foreground">Choose which page you want to connect for Messenger</p>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}

        {!isLoading && pages.length === 0 && (
          <Card className="flex flex-col items-center justify-center p-12">
            <div className="text-center">
              <Facebook className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium">No pages found</h3>
              <p className="text-muted-foreground mt-1">
                You don&apos;t have any Facebook Pages or haven&apos;t granted access to them.
              </p>
              <Button className="mt-4" onClick={() => router.push("/channels/facebook")}>
                Go Back
              </Button>
            </div>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => (
            <Card key={page.id} className="hover:border-blue-500 transition-colors">
              <CardHeader>
                <CardTitle className="text-lg font-medium flex items-center gap-2">
                  <Facebook className="h-5 w-5 text-blue-600" />
                  {page.name}
                </CardTitle>
                <CardDescription>
                  {page.category && <span className="text-sm">{page.category}</span>}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  onClick={() => handleConnectPage(page)}
                  disabled={connectingPageId !== null}
                >
                  {connectingPageId === page.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Connect This Page
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </>
  )
}
