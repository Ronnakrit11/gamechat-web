"use client"

import * as React from "react"
import { Facebook, Loader2, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { whatsappEmbeddedApi, type WhatsAppAccount } from "@/lib/api"
import { toast } from "sonner"

interface WhatsAppEmbeddedSignupModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (account: WhatsAppAccount) => void
  facebookAppId: string
}

type Step = "ready" | "connecting" | "success" | "error"

declare global {
  interface Window {
    FB: any
    fbAsyncInit: () => void
  }
}

export function WhatsAppEmbeddedSignupModal({
  open,
  onOpenChange,
  onSuccess,
  facebookAppId,
}: WhatsAppEmbeddedSignupModalProps) {
  const [step, setStep] = React.useState<Step>("ready")
  const [error, setError] = React.useState<string>("")
  const [isLoading, setIsLoading] = React.useState(false)
  const [sdkLoaded, setSdkLoaded] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setStep("ready")
      setError("")
      return
    }

    // Load Facebook SDK
    if (window.FB) {
      setSdkLoaded(true)
      return
    }

    window.fbAsyncInit = function () {
      window.FB.init({
        appId: facebookAppId,
        cookie: true,
        xfbml: true,
        version: "v18.0",
      })
      setSdkLoaded(true)
    }

    // Load SDK script
    if (!document.getElementById("facebook-jssdk")) {
      const script = document.createElement("script")
      script.id = "facebook-jssdk"
      script.src = "https://connect.facebook.net/en_US/sdk.js"
      script.async = true
      script.defer = true
      document.body.appendChild(script)
    }
  }, [open, facebookAppId])

  const handleFacebookLogin = () => {
    if (!window.FB) {
      toast.error("Facebook SDK not loaded. Please try again.")
      return
    }

    setIsLoading(true)
    setStep("connecting")

    // Launch Facebook Login with WhatsApp Business permissions
    window.FB.login(
      function (response: any) {
        if (response.authResponse) {
          // User logged in successfully
          handleEmbeddedSignup(response.authResponse.accessToken)
        } else {
          setError("Facebook login was cancelled")
          setStep("error")
          setIsLoading(false)
        }
      },
      {
        config_id: "", // Will be set after Meta configuration
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {
            // WhatsApp Business specific setup
          },
          featureType: "",
          sessionInfoVersion: "2",
        },
      }
    )
  }

  const launchWhatsAppSignup = () => {
    if (!window.FB) {
      toast.error("Facebook SDK not loaded. Please try again.")
      return
    }

    setIsLoading(true)
    setStep("connecting")

    // Use the WhatsApp Embedded Signup flow
    window.FB.login(
      function (response: any) {
        if (response.authResponse) {
          const code = response.authResponse.code
          if (code) {
            // Exchange code for token via backend
            exchangeCodeForToken(code)
          } else if (response.authResponse.accessToken) {
            // Direct token flow
            handleEmbeddedSignup(response.authResponse.accessToken)
          }
        } else {
          setError("WhatsApp signup was cancelled")
          setStep("error")
          setIsLoading(false)
        }
      },
      {
        scope: "whatsapp_business_management,whatsapp_business_messaging",
        extras: {
          feature: "whatsapp_embedded_signup",
          version: 2,
          sessionInfoVersion: 2,
        },
      }
    )
  }

  const exchangeCodeForToken = async (code: string) => {
    try {
      const response = await fetch("/api/channels/whatsapp/embedded-signup/exchange", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      })

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.message || "Failed to exchange code")
      }

      const account = await response.json()
      setStep("success")
      onSuccess(account)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect WhatsApp")
      setStep("error")
    } finally {
      setIsLoading(false)
    }
  }

  const handleEmbeddedSignup = async (accessToken: string) => {
    try {
      // Get WABA info from the token
      const debugResponse = await fetch(
        `https://graph.facebook.com/v18.0/debug_token?input_token=${accessToken}&access_token=${accessToken}`
      )
      const debugData = await debugResponse.json()

      // Extract WABA ID and phone number ID from granular scopes
      let wabaId = ""
      let phoneNumberId = ""

      if (debugData.data?.granular_scopes) {
        for (const scope of debugData.data.granular_scopes) {
          if (scope.scope === "whatsapp_business_management" && scope.target_ids?.length > 0) {
            wabaId = scope.target_ids[0]
          }
          if (scope.scope === "whatsapp_business_messaging" && scope.target_ids?.length > 0) {
            phoneNumberId = scope.target_ids[0]
          }
        }
      }

      if (!wabaId) {
        throw new Error("No WhatsApp Business Account found. Please make sure you selected a business account.")
      }

      // Get phone numbers from WABA
      if (!phoneNumberId) {
        const phoneResponse = await fetch(
          `https://graph.facebook.com/v18.0/${wabaId}/phone_numbers?access_token=${accessToken}`
        )
        const phoneData = await phoneResponse.json()
        if (phoneData.data?.length > 0) {
          phoneNumberId = phoneData.data[0].id
        }
      }

      if (!phoneNumberId) {
        throw new Error("No phone number found in your WhatsApp Business Account.")
      }

      // Send to backend to create account
      const result = await whatsappEmbeddedApi.processData({
        phone_number_id: phoneNumberId,
        waba_id: wabaId,
        access_token: accessToken,
      })

      if (result.error) {
        throw new Error(result.error)
      }

      setStep("success")
      onSuccess(result.data!)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect WhatsApp")
      setStep("error")
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    onOpenChange(false)
  }

  const handleRetry = () => {
    setStep("ready")
    setError("")
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Facebook className="h-5 w-5 text-blue-600" />
            Connect WhatsApp Business
          </DialogTitle>
          <DialogDescription>
            {step === "ready" && "Connect your WhatsApp Business account via Facebook"}
            {step === "connecting" && "Connecting to WhatsApp Business..."}
            {step === "success" && "Successfully connected!"}
            {step === "error" && "Connection failed"}
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {step === "ready" && (
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-lg space-y-2">
                <p className="text-sm font-medium text-blue-900">What you&apos;ll need:</p>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• A Facebook Business account</li>
                  <li>• A WhatsApp Business account linked to your business</li>
                  <li>• Access to verify your phone number</li>
                </ul>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">How it works:</p>
                <ol className="text-sm text-muted-foreground space-y-1">
                  <li>1. Click &quot;Connect with Facebook&quot;</li>
                  <li>2. Log in to your Facebook account</li>
                  <li>3. Select your Business Manager</li>
                  <li>4. Choose your WhatsApp Business number</li>
                  <li>5. Verify with OTP</li>
                </ol>
              </div>

              <Button
                onClick={launchWhatsAppSignup}
                disabled={!sdkLoaded || isLoading}
                className="w-full bg-[#1877F2] hover:bg-[#166FE5]"
              >
                {!sdkLoaded ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <Facebook className="mr-2 h-4 w-4" />
                    Connect with Facebook
                  </>
                )}
              </Button>
            </div>
          )}

          {step === "connecting" && (
            <div className="flex flex-col items-center space-y-4 py-8">
              <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
              <p className="text-center text-muted-foreground">
                Please complete the signup in the Facebook popup...
              </p>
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
                Your WhatsApp Business account has been successfully connected.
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
