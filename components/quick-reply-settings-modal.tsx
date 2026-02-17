"use client"

import * as React from "react"
import { Plus, Pencil, Trash2, Loader2, MessageSquare } from "lucide-react"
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
import { Textarea } from "@/components/ui/textarea"
import { lineAccountApi, type QuickReply } from "@/lib/api"
import { toast } from "sonner"

interface QuickReplySettingsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  lineAccountId: string
  lineAccountName: string
}

export function QuickReplySettingsModal({
  open,
  onOpenChange,
  lineAccountId,
  lineAccountName,
}: QuickReplySettingsModalProps) {
  const [quickReplies, setQuickReplies] = React.useState<QuickReply[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [isEditing, setIsEditing] = React.useState<string | null>(null)
  const [isCreating, setIsCreating] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)

  const [editTitle, setEditTitle] = React.useState("")
  const [editContent, setEditContent] = React.useState("")

  React.useEffect(() => {
    if (open) {
      fetchQuickReplies()
    }
  }, [open, lineAccountId])

  const fetchQuickReplies = async () => {
    setIsLoading(true)
    const response = await lineAccountApi.listQuickReplies(lineAccountId)
    if (response.data) {
      setQuickReplies(response.data)
    }
    setIsLoading(false)
  }

  const handleCreate = async () => {
    if (!editTitle.trim() || !editContent.trim()) {
      toast.error("กรุณากรอกชื่อและข้อความ")
      return
    }

    setIsSaving(true)
    const response = await lineAccountApi.createQuickReply(lineAccountId, {
      title: editTitle,
      content: editContent,
    })

    if (response.data) {
      setQuickReplies([...quickReplies, response.data])
      setIsCreating(false)
      setEditTitle("")
      setEditContent("")
      toast.success("เพิ่มข้อความสำเร็จ")
    } else {
      toast.error(response.error || "เกิดข้อผิดพลาด")
    }
    setIsSaving(false)
  }

  const handleUpdate = async (replyId: string) => {
    if (!editTitle.trim() || !editContent.trim()) {
      toast.error("กรุณากรอกชื่อและข้อความ")
      return
    }

    setIsSaving(true)
    const response = await lineAccountApi.updateQuickReply(lineAccountId, replyId, {
      title: editTitle,
      content: editContent,
    })

    if (response.data) {
      setQuickReplies(quickReplies.map((qr) => (qr.id === replyId ? response.data! : qr)))
      setIsEditing(null)
      setEditTitle("")
      setEditContent("")
      toast.success("แก้ไขข้อความสำเร็จ")
    } else {
      toast.error(response.error || "เกิดข้อผิดพลาด")
    }
    setIsSaving(false)
  }

  const handleDelete = async (replyId: string) => {
    const response = await lineAccountApi.deleteQuickReply(lineAccountId, replyId)
    if (!response.error) {
      setQuickReplies(quickReplies.filter((qr) => qr.id !== replyId))
      toast.success("ลบข้อความสำเร็จ")
    } else {
      toast.error(response.error || "เกิดข้อผิดพลาด")
    }
  }

  const startEdit = (qr: QuickReply) => {
    setIsEditing(qr.id)
    setEditTitle(qr.title)
    setEditContent(qr.content)
    setIsCreating(false)
  }

  const startCreate = () => {
    setIsCreating(true)
    setIsEditing(null)
    setEditTitle("")
    setEditContent("")
  }

  const cancelEdit = () => {
    setIsEditing(null)
    setIsCreating(false)
    setEditTitle("")
    setEditContent("")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Quick Replies - {lineAccountName}
          </DialogTitle>
          <DialogDescription>
            จัดการข้อความสำเร็จรูปสำหรับส่งให้ลูกค้า
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              {quickReplies.map((qr) => (
                <div key={qr.id} className="border rounded-lg p-4">
                  {isEditing === qr.id ? (
                    <div className="space-y-3">
                      <div>
                        <Label>ชื่อ</Label>
                        <Input
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="ชื่อข้อความ"
                        />
                      </div>
                      <div>
                        <Label>ข้อความ</Label>
                        <Textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          placeholder="เนื้อหาข้อความ"
                          rows={3}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => handleUpdate(qr.id)} disabled={isSaving}>
                          {isSaving && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                          บันทึก
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit}>
                          ยกเลิก
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{qr.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">
                          {qr.content}
                        </p>
                      </div>
                      <div className="flex gap-1 ml-2">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => startEdit(qr)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(qr.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {isCreating && (
                <div className="border rounded-lg p-4 border-primary">
                  <div className="space-y-3">
                    <div>
                      <Label>ชื่อ</Label>
                      <Input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="ชื่อข้อความ เช่น ทักทาย, ขอบคุณ"
                      />
                    </div>
                    <div>
                      <Label>ข้อความ</Label>
                      <Textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        placeholder="เนื้อหาข้อความที่จะส่งให้ลูกค้า"
                        rows={3}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleCreate} disabled={isSaving}>
                        {isSaving && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                        เพิ่ม
                      </Button>
                      <Button size="sm" variant="outline" onClick={cancelEdit}>
                        ยกเลิก
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {quickReplies.length === 0 && !isCreating && (
                <div className="text-center py-8 text-muted-foreground">
                  ยังไม่มีข้อความสำเร็จรูป
                </div>
              )}
            </>
          )}
        </div>

        <DialogFooter>
          {!isCreating && !isEditing && (
            <Button onClick={startCreate}>
              <Plus className="mr-2 h-4 w-4" />
              เพิ่มข้อความใหม่
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
