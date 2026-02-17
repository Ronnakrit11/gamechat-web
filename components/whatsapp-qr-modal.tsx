"use client"

import * as React from "react"
import { QrCode, Loader2, CheckCircle2, XCircle, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { wahaApi, type WAHAAccount } from "@/lib/api"
import { toast } from "sonner"
import QRCode from "qrcode"

interface WhatsAppQRModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (account: WAHAAccount) => void
}

type Step = "name" | "qr" | "success" | "error"

export function WhatsAppQRModal({
  open,
  onOpenChange,
  onSuccess,
}: WhatsAppQRModalProps) {
  const [step, setStep] = React.useState<Step>("name")
  const [name, setName] = React.useState("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [account, setAccount] = React.useState<WAHAAccount | null>(null)
  const [qrCodeDataUrl, setQrCodeDataUrl] = React.useState<string>("")
  const [error, setError] = React.useState<string>("")

  const pollIntervalRef = React.useRef<NodeJS.Timeout | null>(null)

  React.useEffect(() => {
    if (!open) {
      // Reset state when modal closes
      setStep("name")
      setName("")
      setAccount(null)
      setQrCodeDataUrl("")
      setError("")
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
    }
  }, [open])

  const handleCreateSession = async () => {
    if (!name.trim()) {
      toast.error("Please enter a name")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const response = await wahaApi.create({ name: name.trim() })
      if (response.error) {
        throw new Error(response.error)
      }

      setAccount(response.data!)
      setStep("qr")
      
      // Start fetching QR code
      await fetchQRCode(response.data!.id)
      
      // Start polling for status
      startPolling(response.data!.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create session")
      setStep("error")
    } finally {
      setIsLoading(false)
    }
  }

  const fetchQRCode = async (accountId: string) => {
    try {
      const response = await wahaApi.getQRCode(accountId)
      if (response.error) {
        throw new Error(response.error)
      }

      if (response.data?.qrCode) {
        // Generate QR code image from the value
        const dataUrl = await QRCode.toDataURL(response.data.qrCode, {
          width: 256,
          margin: 2,
        })
        setQrCodeDataUrl(dataUrl)
      }
    } catch (err) {
      console.error("Failed to fetch QR code:", err)
      // Will retry on next poll
    }
  }

  const startPolling = (accountId: string) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
    }

    pollIntervalRef.current = setInterval(async () => {
      try {
        const response = await wahaApi.getStatus(accountId)
        if (response.data?.status === "WORKING" || response.data?.status === "CONNECTED") {
          // Successfully connected!
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
          setStep("success")
          
          // Fetch updated account info
          const accountResponse = await wahaApi.list()
          const updatedAccount = accountResponse.data?.find(a => a.id === accountId)
          if (updatedAccount) {
            onSuccess(updatedAccount)
          }
        } else if (response.data?.status === "SCAN_QR_CODE") {
          // Still waiting for scan, refresh QR code
          await fetchQRCode(accountId)
        } else if (response.data?.status === "FAILED") {
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
          setError("Connection failed. Please try again.")
          setStep("error")
        }
      } catch (err) {
        console.error("Polling error:", err)
      }
    }, 3000) // Poll every 3 seconds
  }

  const handleRetry = () => {
    setStep("name")
    setError("")
    setQrCodeDataUrl("")
  }

  const handleClose = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-green-600" />
            Connect WhatsApp
          </DialogTitle>
          <DialogDescription>
            {step === "name" && "Enter a name for this WhatsApp connection"}
            {step === "qr" && "Scan the QR code with your WhatsApp app"}
            {step === "success" && "Successfully connected!"}
            {step === "error" && "Connection failed"}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {step === "name" && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Connection Name</Label>
                <Input
                  id="name"
                  placeholder="My WhatsApp Business"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreateSession()}
                />
              </div>
              <Button 
                onClick={handleCreateSession} 
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </div>
          )}

          {step === "qr" && (
            <div className="flex flex-col items-center space-y-4">
              {qrCodeDataUrl ? (
                <div className="bg-white p-4 rounded-lg">
                  <img 
                    src={qrCodeDataUrl} 
                    alt="WhatsApp QR Code" 
                    className="w-64 h-64"
                  />
                </div>
              ) : (
                <div className="w-64 h-64 flex items-center justify-center bg-muted rounded-lg">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              )}
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  1. Open WhatsApp on your phone
                </p>
                <p className="text-sm text-muted-foreground">
                  2. Go to Settings → Linked Devices
                </p>
                <p className="text-sm text-muted-foreground">
                  3. Tap "Link a Device" and scan this QR code
                </p>
              </div>
              <Button 
                variant="outline" 
                onClick={() => account && fetchQRCode(account.id)}
                size="sm"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh QR Code
              </Button>
            </div>
          )}

          {step === "success" && (
            <div className="flex flex-col items-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <p className="text-center text-lg font-medium">
                WhatsApp Connected!
              </p>
              <p className="text-center text-sm text-muted-foreground">
                Your WhatsApp account has been successfully connected.
                You can now receive and send messages.
              </p>
              <Button onClick={handleClose} className="w-full">
                Done
              </Button>
            </div>
          )}

          {step === "error" && (
            <div className="flex flex-col items-center space-y-4">
              <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
              <p className="text-center text-lg font-medium">
                Connection Failed
              </p>
              <p className="text-center text-sm text-muted-foreground">
                {error || "Something went wrong. Please try again."}
              </p>
              <div className="flex gap-2 w-full">
                <Button variant="outline" onClick={handleClose} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleRetry} className="flex-1">
                  Try Again
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
