"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Loader2, Facebook } from "lucide-react"

interface AddFacebookPageModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: { name: string; pageId: string; pageName: string; pageAccessToken: string }) => Promise<void>
}

export function AddFacebookPageModal({ open, onOpenChange, onSubmit }: AddFacebookPageModalProps) {
  const [isLoading, setIsLoading] = React.useState(false)
  const [formData, setFormData] = React.useState({
    name: "",
    pageId: "",
    pageName: "",
    pageAccessToken: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      await onSubmit(formData)
      setFormData({ name: "", pageId: "", pageName: "", pageAccessToken: "" })
      onOpenChange(false)
    } catch (error) {
      console.error("Failed to add Facebook page:", error)
    }
    setIsLoading(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Facebook className="h-5 w-5 text-blue-600" />
            Add Facebook Page
          </DialogTitle>
          <DialogDescription>
            Connect your Facebook Page to receive and respond to Messenger messages.
            You&apos;ll need your Page Access Token from Meta Developer Portal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Display Name</Label>
              <Input
                id="name"
                placeholder="My Facebook Page"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <p className="text-sm text-muted-foreground">
                A friendly name to identify this page in your dashboard
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pageId">Page ID</Label>
              <Input
                id="pageId"
                placeholder="123456789012345"
                value={formData.pageId}
                onChange={(e) => setFormData({ ...formData, pageId: e.target.value })}
                required
              />
              <p className="text-sm text-muted-foreground">
                Find this in your Facebook Page settings or Meta Business Suite
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pageName">Page Name (Optional)</Label>
              <Input
                id="pageName"
                placeholder="My Business Page"
                value={formData.pageName}
                onChange={(e) => setFormData({ ...formData, pageName: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pageAccessToken">Page Access Token</Label>
              <Input
                id="pageAccessToken"
                type="password"
                placeholder="EAAxxxxxxxx..."
                value={formData.pageAccessToken}
                onChange={(e) => setFormData({ ...formData, pageAccessToken: e.target.value })}
                required
              />
              <p className="text-sm text-muted-foreground">
                Generate a Page Access Token from Meta Developer Portal → Your App → Messenger → Settings
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Page
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
