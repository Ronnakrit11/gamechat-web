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
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Plus, Trash2, ChevronDown, ChevronRight, Menu } from "lucide-react"
import { facebookPageApi, type PersistentMenuItem } from "@/lib/api"
import { toast } from "sonner"

interface FacebookPersistentMenuModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pageId: string
  pageName: string
}

type ItemType = "postback" | "web_url" | "nested"

interface EditableItem {
  type: ItemType
  title: string
  payload: string
  url: string
  webviewHeightRatio: "compact" | "tall" | "full"
  callToActions: EditableItem[]
  expanded: boolean
}

function toEditable(items: PersistentMenuItem[]): EditableItem[] {
  return (items || []).map((it) => ({
    type: (it.type as ItemType) || "postback",
    title: it.title || "",
    payload: it.payload || "",
    url: it.url || "",
    webviewHeightRatio: (it.webviewHeightRatio as "compact" | "tall" | "full") || "full",
    callToActions: (it.callToActions || []).map((child) => ({
      type: (child.type as ItemType) || "postback",
      title: child.title || "",
      payload: child.payload || "",
      url: child.url || "",
      webviewHeightRatio: (child.webviewHeightRatio as "compact" | "tall" | "full") || "full",
      callToActions: [],
      expanded: false,
    })),
    expanded: false,
  }))
}

function fromEditable(items: EditableItem[]): PersistentMenuItem[] {
  return items.map((it) => {
    const item: PersistentMenuItem = {
      type: it.type,
      title: it.title,
    }
    if (it.type === "postback") {
      item.payload = it.payload || it.title
    } else if (it.type === "web_url") {
      item.url = it.url
      item.webviewHeightRatio = it.webviewHeightRatio
    } else if (it.type === "nested") {
      item.callToActions = it.callToActions.map((child) => ({
        type: child.type,
        title: child.title,
        payload: child.type === "postback" ? child.payload || child.title : undefined,
        url: child.type === "web_url" ? child.url : undefined,
        webviewHeightRatio: child.type === "web_url" ? child.webviewHeightRatio : undefined,
      }))
    }
    return item
  })
}

function newItem(): EditableItem {
  return {
    type: "postback",
    title: "",
    payload: "",
    url: "",
    webviewHeightRatio: "full",
    callToActions: [],
    expanded: false,
  }
}

export function FacebookPersistentMenuModal({
  open,
  onOpenChange,
  pageId,
  pageName,
}: FacebookPersistentMenuModalProps) {
  const [enabled, setEnabled] = React.useState(false)
  const [items, setItems] = React.useState<EditableItem[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (open && pageId) {
      loadMenu()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pageId])

  const loadMenu = async () => {
    setIsLoading(true)
    try {
      const res = await facebookPageApi.getPersistentMenu(pageId)
      if (res.data) {
        setEnabled(res.data.enabled)
        setItems(toEditable(res.data.items))
      } else if (res.error) {
        toast.error(res.error)
      }
    } catch {
      toast.error("Failed to load persistent menu")
    }
    setIsLoading(false)
  }

  const handleSave = async () => {
    // Validation
    if (enabled) {
      if (items.length === 0) {
        toast.error("Add at least one menu item or disable the menu")
        return
      }
      for (const it of items) {
        if (!it.title.trim()) {
          toast.error("Every menu item needs a title")
          return
        }
        if (it.type === "web_url" && !it.url.trim()) {
          toast.error(`URL is required for "${it.title || "untitled"}"`)
          return
        }
        if (it.type === "nested") {
          if (it.callToActions.length === 0) {
            toast.error(`Nested menu "${it.title}" needs at least one sub-item`)
            return
          }
          for (const child of it.callToActions) {
            if (!child.title.trim()) {
              toast.error("Every sub-menu item needs a title")
              return
            }
            if (child.type === "web_url" && !child.url.trim()) {
              toast.error(`URL is required for "${child.title || "untitled"}"`)
              return
            }
          }
        }
      }
    }

    setIsSaving(true)
    try {
      const res = await facebookPageApi.setPersistentMenu(pageId, {
        enabled,
        items: fromEditable(items),
      })
      if (res.data) {
        setEnabled(res.data.enabled)
        setItems(toEditable(res.data.items))
        toast.success(
          enabled
            ? "Persistent menu applied to Facebook"
            : "Persistent menu disabled on Facebook"
        )
        onOpenChange(false)
      } else if (res.error) {
        toast.error(res.error)
      }
    } catch {
      toast.error("Failed to save persistent menu")
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    setIsSaving(true)
    try {
      const res = await facebookPageApi.deletePersistentMenu(pageId)
      if (!res.error) {
        setEnabled(false)
        setItems([])
        toast.success("Persistent menu removed from Facebook")
        onOpenChange(false)
      } else {
        toast.error(res.error)
      }
    } catch {
      toast.error("Failed to remove persistent menu")
    }
    setIsSaving(false)
  }

  const updateItem = (idx: number, patch: Partial<EditableItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)))
  }

  const updateChild = (idx: number, cidx: number, patch: Partial<EditableItem>) => {
    setItems((prev) =>
      prev.map((it, i) =>
        i === idx
          ? {
              ...it,
              callToActions: it.callToActions.map((c, j) =>
                j === cidx ? { ...c, ...patch } : c
              ),
            }
          : it
      )
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Menu className="h-5 w-5" />
            Persistent Menu — {pageName}
          </DialogTitle>
          <DialogDescription>
            Configure the persistent menu that appears in the Messenger conversation for this page.
            Facebook allows up to 3 top-level buttons, each with up to 5 nested items.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="menu-enabled" className="text-sm font-medium">
                  Enable Persistent Menu
                </Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  When enabled, the menu is applied live to your Facebook page.
                </p>
              </div>
              <Switch
                id="menu-enabled"
                checked={enabled}
                onCheckedChange={setEnabled}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Menu Buttons</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setItems([...items, newItem()])}
                  disabled={items.length >= 3}
                >
                  <Plus className="mr-1 h-3 w-3" />
                  Add Button
                  {items.length >= 3 && " (max 3)"}
                </Button>
              </div>

              {items.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6 border rounded-md border-dashed">
                  No menu buttons yet. Click &quot;Add Button&quot; to create one.
                </p>
              )}

              {items.map((item, idx) => (
                <div key={idx} className="rounded-md border p-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => updateItem(idx, { expanded: !item.expanded })}
                      disabled={item.type !== "nested" || item.callToActions.length === 0}
                    >
                      {item.expanded ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </Button>
                    <Input
                      placeholder="Button title (max 20 chars)"
                      value={item.title}
                      maxLength={20}
                      onChange={(e) => updateItem(idx, { title: e.target.value })}
                      className="flex-1"
                    />
                    <Select
                      value={item.type}
                      onValueChange={(v) =>
                        updateItem(idx, {
                          type: v as ItemType,
                          expanded: v === "nested" ? true : item.expanded,
                        })
                      }
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="postback">Postback</SelectItem>
                        <SelectItem value="web_url">Web URL</SelectItem>
                        <SelectItem value="nested">Sub-menu</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {item.type === "postback" && (
                    <div className="pl-9">
                      <Label className="text-xs text-muted-foreground">
                        Payload (sent back to your webhook when tapped)
                      </Label>
                      <Input
                        placeholder="e.g. VIEW_PRODUCTS"
                        value={item.payload}
                        onChange={(e) => updateItem(idx, { payload: e.target.value })}
                        className="mt-1"
                      />
                    </div>
                  )}

                  {item.type === "web_url" && (
                    <div className="pl-9 space-y-2">
                      <div>
                        <Label className="text-xs text-muted-foreground">URL</Label>
                        <Input
                          placeholder="https://example.com"
                          value={item.url}
                          onChange={(e) => updateItem(idx, { url: e.target.value })}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">
                          Webview height
                        </Label>
                        <Select
                          value={item.webviewHeightRatio}
                          onValueChange={(v) =>
                            updateItem(idx, {
                              webviewHeightRatio: v as "compact" | "tall" | "full",
                            })
                          }
                        >
                          <SelectTrigger className="w-[150px] mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="compact">Compact</SelectItem>
                            <SelectItem value="tall">Tall</SelectItem>
                            <SelectItem value="full">Full</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {item.type === "nested" && (
                    <div className="pl-9 space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs text-muted-foreground">
                          Sub-menu items (max 5)
                        </Label>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateItem(idx, {
                              callToActions: [...item.callToActions, newItem()],
                              expanded: true,
                            })
                          }
                          disabled={item.callToActions.length >= 5}
                        >
                          <Plus className="mr-1 h-3 w-3" />
                          Add Sub-item
                        </Button>
                      </div>

                      {item.expanded &&
                        item.callToActions.map((child, cidx) => (
                          <div
                            key={cidx}
                            className="rounded-md border bg-muted/30 p-2 space-y-2"
                          >
                            <div className="flex items-center gap-2">
                              <Input
                                placeholder="Sub-item title"
                                value={child.title}
                                maxLength={20}
                                onChange={(e) =>
                                  updateChild(idx, cidx, { title: e.target.value })
                                }
                                className="flex-1"
                              />
                              <Select
                                value={child.type}
                                onValueChange={(v) =>
                                  updateChild(idx, cidx, { type: v as ItemType })
                                }
                              >
                                <SelectTrigger className="w-[120px]">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="postback">Postback</SelectItem>
                                  <SelectItem value="web_url">Web URL</SelectItem>
                                </SelectContent>
                              </Select>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                onClick={() =>
                                  updateItem(idx, {
                                    callToActions: item.callToActions.filter(
                                      (_, j) => j !== cidx
                                    ),
                                  })
                                }
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                            {child.type === "postback" && (
                              <Input
                                placeholder="Payload"
                                value={child.payload}
                                onChange={(e) =>
                                  updateChild(idx, cidx, { payload: e.target.value })
                                }
                              />
                            )}
                            {child.type === "web_url" && (
                              <Input
                                placeholder="https://example.com"
                                value={child.url}
                                onChange={(e) =>
                                  updateChild(idx, cidx, { url: e.target.value })
                                }
                              />
                            )}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          {items.length > 0 && (
            <Button
              variant="outline"
              onClick={handleDelete}
              disabled={isSaving || isLoading}
              className="mr-auto text-destructive hover:text-destructive"
            >
              Remove from Facebook
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving || isLoading}>
            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save & Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
