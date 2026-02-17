"use client"

import * as React from "react"
import { Plus, Trash2, Settings, Send, Phone, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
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
import { telegramAccountApi, type TelegramAccount } from "@/lib/api"

export default function TelegramChannelsPage() {
  const [accounts, setAccounts] = React.useState<TelegramAccount[]>([])
  const [isModalOpen, setIsModalOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedAccount, setSelectedAccount] = React.useState<TelegramAccount | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false)

  const [step, setStep] = React.useState<"phone" | "code">("phone")
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formData, setFormData] = React.useState({
    name: "",
    phone: "",
    code: "",
  })

  React.useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    setIsLoading(true)
    const response = await telegramAccountApi.list()
    if (response.data) {
      setAccounts(response.data)
    }
    setIsLoading(false)
  }

  const handleSendCode = async () => {
    if (!formData.phone) {
      toast.error("Phone number is required")
      return
    }

    setIsSubmitting(true)
    const response = await telegramAccountApi.sendCode({
      phone: formData.phone,
      name: formData.name || undefined,
    })
    setIsSubmitting(false)

    if (!response.error && response.data) {
      toast.success("Verification code sent to your Telegram")
      setStep("code")
    } else {
      toast.error(response.error || "Failed to send verification code")
    }
  }

  const handleVerifyCode = async () => {
    if (!formData.code) {
      toast.error("Verification code is required")
      return
    }

    setIsSubmitting(true)
    const response = await telegramAccountApi.verifyCode({
      phone: formData.phone,
      code: formData.code,
    })
    setIsSubmitting(false)

    if (!response.error && response.data) {
      setAccounts([...accounts, response.data])
      setIsModalOpen(false)
      setFormData({ name: "", phone: "", code: "" })
      setStep("phone")
      toast.success("Telegram account connected successfully")
    } else {
      toast.error(response.error || "Verification failed")
    }
  }

  const handleDeleteAccount = async (id: string) => {
    const response = await telegramAccountApi.delete(id)
    if (!response.error) {
      setAccounts(accounts.filter((acc) => acc.id !== id))
      toast.success("Telegram account deleted")
    } else {
      toast.error(response.error)
    }
  }

  const resetModal = () => {
    setFormData({ name: "", phone: "", code: "" })
    setStep("phone")
    setIsModalOpen(false)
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
              <BreadcrumbPage>Telegram</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Telegram Accounts</h2>
            <p className="text-muted-foreground">
              Connect and manage your Telegram accounts
            </p>
          </div>
          <Dialog open={isModalOpen} onOpenChange={(open) => {
            if (!open) resetModal()
            else setIsModalOpen(true)
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Account
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>
                  {step === "phone" ? "Connect Telegram Account" : "Enter Verification Code"}
                </DialogTitle>
                <DialogDescription>
                  {step === "phone" 
                    ? "Enter your phone number to receive a verification code on Telegram."
                    : `We sent a verification code to ${formData.phone} via Telegram.`
                  }
                </DialogDescription>
              </DialogHeader>
              
              {step === "phone" ? (
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Display Name (optional)</Label>
                    <Input
                      id="name"
                      placeholder="My Telegram Account"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+66812345678"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Enter your phone number with country code (e.g., +66 for Thailand)
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="code">Verification Code *</Label>
                    <Input
                      id="code"
                      type="text"
                      placeholder="12345"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      autoFocus
                    />
                    <p className="text-xs text-muted-foreground">
                      Check your Telegram app for the verification code
                    </p>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={resetModal}>
                  Cancel
                </Button>
                {step === "phone" ? (
                  <Button onClick={handleSendCode} disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Send Code
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" onClick={() => setStep("phone")}>
                      Back
                    </Button>
                    <Button onClick={handleVerifyCode} disabled={isSubmitting}>
                      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Verify & Connect
                    </Button>
                  </>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : accounts.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Send className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Telegram accounts connected</h3>
              <p className="text-muted-foreground text-center mb-4">
                Connect your Telegram account to start receiving messages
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
                    {account.username && <p>@{account.username}</p>}
                    <p className="flex items-center gap-1 mt-1">
                      <Phone className="h-3 w-3" />
                      {account.phone}
                    </p>
                    <p className="font-mono mt-1">ID: {account.userId}</p>
                  </div>
                  <div className="flex gap-2">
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
                        if (confirm("Are you sure you want to disconnect this account?")) {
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
                View and manage your Telegram account settings
              </DialogDescription>
            </DialogHeader>
            {selectedAccount && (
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Display Name</Label>
                  <Input defaultValue={selectedAccount.name} />
                </div>
                <div className="grid gap-2">
                  <Label>Phone Number</Label>
                  <Input readOnly value={selectedAccount.phone} />
                </div>
                {selectedAccount.username && (
                  <div className="grid gap-2">
                    <Label>Username</Label>
                    <Input readOnly value={`@${selectedAccount.username}`} />
                  </div>
                )}
                <div className="grid gap-2">
                  <Label>Full Name</Label>
                  <Input readOnly value={`${selectedAccount.firstName || ""} ${selectedAccount.lastName || ""}`.trim() || "-"} />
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
