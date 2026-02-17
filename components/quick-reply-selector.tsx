"use client"

import * as React from "react"
import { MessageSquareText, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { lineAccountApi, type QuickReply } from "@/lib/api"

interface QuickReplySelectorProps {
  lineAccountId: string
  onSelect: (content: string) => void
  disabled?: boolean
}

export function QuickReplySelector({
  lineAccountId,
  onSelect,
  disabled,
}: QuickReplySelectorProps) {
  const [open, setOpen] = React.useState(false)
  const [quickReplies, setQuickReplies] = React.useState<QuickReply[]>([])
  const [isLoading, setIsLoading] = React.useState(false)

  React.useEffect(() => {
    if (open && lineAccountId) {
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

  const handleSelect = (content: string) => {
    onSelect(content)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 shrink-0"
          disabled={disabled || !lineAccountId}
          title="Quick Replies"
        >
          <MessageSquareText className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <div className="p-3 border-b">
          <h4 className="font-medium text-sm">Quick Replies</h4>
          <p className="text-xs text-muted-foreground">เลือกข้อความสำเร็จรูป</p>
        </div>
        <ScrollArea className="h-[300px]">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : quickReplies.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground px-4">
              ยังไม่มีข้อความสำเร็จรูป
              <br />
              <span className="text-xs">ไปที่ Settings ของ LINE OA เพื่อเพิ่ม</span>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {quickReplies.map((qr) => (
                <button
                  key={qr.id}
                  className="w-full text-left p-3 rounded-md hover:bg-muted transition-colors"
                  onClick={() => handleSelect(qr.content)}
                >
                  <div className="font-medium text-sm">{qr.title}</div>
                  <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {qr.content}
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
