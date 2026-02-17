"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Loader2, CheckCircle, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { instagramAccountApi } from "@/lib/api"
import { toast } from "sonner"

export default function InstagramCallbackPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = React.useState<"loading" | "success" | "error">("loading")
  const [message, setMessage] = React.useState("")
  const [connectedCount, setConnectedCount] = React.useState(0)
  const processedRef = React.useRef(false)

  React.useEffect(() => {
    const code = searchParams.get("code")
    const error = searchParams.get("error")
    const errorDescription = searchParams.get("error_description")

    if (processedRef.current) return
    processedRef.current = true

    if (error) {
      setStatus("error")
      setMessage(errorDescription || error || "Authorization failed")
      return
    }

    if (!code) {
      setStatus("error")
      setMessage("No authorization code received")
      return
    }

    const exchangeCode = async () => {
      try {
        const response = await instagramAccountApi.oauthCallback(code)
        
        if (response.error) {
          setStatus("error")
          setMessage(response.error)
          return
        }

        if (response.data) {
          setStatus("success")
          setMessage(response.data.message)
          setConnectedCount(response.data.accounts?.length || 0)
          toast.success(response.data.message)
        }
      } catch (err) {
        setStatus("error")
        setMessage("Failed to connect Instagram account")
      }
    }

    exchangeCode()
  }, [searchParams])

  return (
    <div className="flex items-center justify-center min-h-screen p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            {status === "loading" && (
              <>
                <Loader2 className="h-6 w-6 animate-spin" />
                Connecting Instagram
              </>
            )}
            {status === "success" && (
              <>
                <CheckCircle className="h-6 w-6 text-green-500" />
                Connected Successfully
              </>
            )}
            {status === "error" && (
              <>
                <XCircle className="h-6 w-6 text-red-500" />
                Connection Failed
              </>
            )}
          </CardTitle>
          <CardDescription>
            {status === "loading" && "Please wait while we connect your Instagram account..."}
            {status === "success" && `${connectedCount} Instagram account(s) connected`}
            {status === "error" && message}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          {status !== "loading" && (
            <Button onClick={() => router.push("/channels/instagram")}>
              Go to Instagram Channels
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
