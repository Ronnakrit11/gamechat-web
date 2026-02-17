"use client"

import * as React from "react"
import { Tag, Plus, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { tagApi, inboxApi, type Tag as TagType } from "@/lib/api"
import type { ConversationTag } from "@/store/inbox.store"
import { toast } from "sonner"

interface ConversationTagSelectorProps {
  conversationId: string
  currentTags: ConversationTag[]
  onTagsChange: (tags: ConversationTag[]) => void
}

export function ConversationTagSelector({
  conversationId,
  currentTags,
  onTagsChange,
}: ConversationTagSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [allTags, setAllTags] = React.useState<TagType[]>([])
  const [isLoading, setIsLoading] = React.useState(false)

  React.useEffect(() => {
    if (isOpen) {
      fetchTags()
    }
  }, [isOpen])

  const fetchTags = async () => {
    setIsLoading(true)
    const response = await tagApi.list()
    if (response.data) {
      setAllTags(response.data)
    }
    setIsLoading(false)
  }

  const handleToggleTag = async (tag: TagType) => {
    const isSelected = currentTags.some((t) => t.id === tag.id)

    if (isSelected) {
      const response = await inboxApi.removeTagFromConversation(conversationId, tag.id)
      if (response.error) {
        toast.error(response.error)
        return
      }
      onTagsChange(currentTags.filter((t) => t.id !== tag.id))
    } else {
      const response = await inboxApi.addTagToConversation(conversationId, tag.id)
      if (response.error) {
        toast.error(response.error)
        return
      }
      onTagsChange([...currentTags, { id: tag.id, name: tag.name, color: tag.color }])
    }
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 px-2 gap-1">
          <Tag className="h-3 w-3" />
          <span className="text-xs">Tags</span>
          {currentTags.length > 0 && (
            <span className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">
              {currentTags.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-2" align="end">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground px-2 py-1">เลือก Tags</p>
          {isLoading ? (
            <p className="text-xs text-muted-foreground px-2 py-2">กำลังโหลด...</p>
          ) : allTags.length === 0 ? (
            <p className="text-xs text-muted-foreground px-2 py-2">ยังไม่มี Tag</p>
          ) : (
            allTags.map((tag) => {
              const isSelected = currentTags.some((t) => t.id === tag.id)
              return (
                <button
                  key={tag.id}
                  onClick={() => handleToggleTag(tag)}
                  className={cn(
                    "w-full flex items-center gap-2 px-2 py-1.5 rounded text-sm hover:bg-muted transition-colors",
                    isSelected && "bg-muted"
                  )}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="flex-1 text-left truncate">{tag.name}</span>
                  {isSelected && <Check className="h-3 w-3 text-primary shrink-0" />}
                </button>
              )
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
