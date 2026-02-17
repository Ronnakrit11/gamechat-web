"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { ExternalLink, Loader2 } from "lucide-react"
import { tiktokShopApi, type TikTokShopAccount } from "@/lib/api"

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  appKey: z.string().min(1, "App Key is required"),
  appSecret: z.string().min(1, "App Secret is required"),
})

type FormValues = z.infer<typeof formSchema>

interface AddTikTokShopAccountModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: FormValues) => Promise<TikTokShopAccount | null>
}

export function AddTikTokShopAccountModal({
  open,
  onOpenChange,
  onSubmit,
}: AddTikTokShopAccountModalProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [createdAccount, setCreatedAccount] = React.useState<TikTokShopAccount | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      appKey: "",
      appSecret: "",
    },
  })

  const handleSubmit = async (data: FormValues) => {
    setIsSubmitting(true)
    const account = await onSubmit(data)
    setIsSubmitting(false)
    
    if (account) {
      setCreatedAccount(account)
    }
  }

  const handleConnectTikTok = async () => {
    if (!createdAccount) return
    
    setIsSubmitting(true)
    try {
      const response = await tiktokShopApi.getAuthUrl(createdAccount.id)
      if (response.data?.authUrl) {
        window.location.href = response.data.authUrl
      }
    } catch {
      // Error handled by API
    }
    setIsSubmitting(false)
  }

  const handleClose = () => {
    form.reset()
    setCreatedAccount(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        {!createdAccount ? (
          <>
            <DialogHeader>
              <DialogTitle>Add TikTok Shop Account</DialogTitle>
              <DialogDescription>
                Connect your TikTok Shop to receive and respond to customer messages.
                You need to create an app in TikTok Shop Partner Center first.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., My TikTok Shop" {...field} />
                      </FormControl>
                      <FormDescription>
                        A friendly name to identify this account
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appKey"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Key</FormLabel>
                      <FormControl>
                        <Input placeholder="Your TikTok Shop App Key" {...field} />
                      </FormControl>
                      <FormDescription>
                        From TikTok Shop Partner Center → My Apps
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="appSecret"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>App Secret</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="••••••••••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="rounded-lg border bg-muted/50 p-3 text-sm">
                  <p className="font-medium mb-1">How to get App Key & Secret:</p>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
                    <li>Go to <a href="https://partner.tiktokshop.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">TikTok Shop Partner Center</a></li>
                    <li>Navigate to My Apps → Create App</li>
                    <li>Copy App Key and App Secret</li>
                  </ol>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={handleClose}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Continue
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Connect to TikTok Shop</DialogTitle>
              <DialogDescription>
                Your account has been created. Now authorize access to your TikTok Shop.
              </DialogDescription>
            </DialogHeader>

            <div className="py-6 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <ExternalLink className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-2">{createdAccount.name}</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Click the button below to authorize this app to access your TikTok Shop account.
              </p>
              <Button onClick={handleConnectTikTok} disabled={isSubmitting} size="lg">
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <ExternalLink className="mr-2 h-4 w-4" />
                Connect TikTok Shop
              </Button>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Connect Later
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
