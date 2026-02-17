"use client"

import * as React from "react"
import { Check, CheckCheck, Languages, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { Message } from "@/store/inbox.store"

interface MessageBubbleProps {
  message: Message
  showAvatar: boolean
  customerName: string
  customerAvatar?: string
  isGroupChat?: boolean
  onImageLoad?: () => void
}

function getInitials(name: string | undefined): string {
  if (!name) return "?"
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"

export function MessageBubble({
  message,
  showAvatar,
  customerName,
  customerAvatar,
  isGroupChat,
  onImageLoad,
}: MessageBubbleProps) {
  const isAgent = message.sender === "agent"
  const [translatedText, setTranslatedText] = React.useState<string | null>(null)
  const [isTranslating, setIsTranslating] = React.useState(false)

  const handleTranslate = async () => {
    if (!message.content || translatedText) return
    
    setIsTranslating(true)
    try {
      const response = await fetch(`${API_URL}/api/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          text: message.content,
          targetLang: "th", // Translate to Thai
        }),
      })
      
      if (!response.ok) throw new Error("Translation failed")
      
      const data = await response.json()
      setTranslatedText(data.translatedText)
    } catch (error) {
      toast.error("แปลภาษาไม่สำเร็จ")
    } finally {
      setIsTranslating(false)
    }
  }
  
  // For group chats, use sender info from message if available
  const displayName = isGroupChat && message.senderName ? message.senderName : customerName
  const displayAvatar = isGroupChat && message.senderAvatar ? message.senderAvatar : customerAvatar

  return (
    <div
      className={cn(
        "flex items-end gap-2 w-full",
        isAgent ? "flex-row-reverse" : "flex-row"
      )}
    >
      {showAvatar ? (
        <Avatar className="h-8 w-8 shrink-0">
          {isAgent ? (
            <>
              <AvatarImage src="/avatars/agent.jpg" />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                AG
              </AvatarFallback>
            </>
          ) : (
            <>
              <AvatarImage src={displayAvatar} />
              <AvatarFallback className="text-xs">
                {getInitials(displayName)}
              </AvatarFallback>
            </>
          )}
        </Avatar>
      ) : (
        <div className="w-8 shrink-0" />
      )}

      <div
        className={cn(
          "max-w-[70%] rounded-2xl px-4 py-2 overflow-hidden",
          isAgent
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted rounded-bl-md"
        )}
      >
        {/* Show sender name for group chats */}
        {isGroupChat && !isAgent && message.senderName && showAvatar && (
          <p className="text-xs font-medium text-primary mb-1">{message.senderName}</p>
        )}
        {message.imageUrl && (
          <a
            href={message.imageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full"
          >
            <img
              src={message.imageUrl}
              alt="Image"
              className="w-full rounded-lg mb-2 cursor-pointer hover:opacity-90 transition-opacity object-contain bg-black/5"
              style={{ maxHeight: "300px" }}
              onLoad={onImageLoad}
            />
          </a>
        )}
        {message.stickerUrl && (
          <img
            src={message.stickerUrl}
            alt="Sticker"
            className="w-32 h-32 object-contain mb-1"
            onLoad={onImageLoad}
          />
        )}
        {message.content && message.content !== "[Image]" && message.content !== "[Sticker]" && (
          <p className="text-sm whitespace-pre-wrap break-words" style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}>{message.content}</p>
        )}
        {/* Translated text */}
        {translatedText && (
          <div className="mt-2 pt-2 border-t border-muted-foreground/20">
            <p className="text-xs text-muted-foreground mb-1">แปล:</p>
            <p className="text-sm whitespace-pre-wrap break-words italic">{translatedText}</p>
          </div>
        )}
        <div
          className={cn(
            "flex items-center justify-end gap-1 mt-1",
            isAgent ? "text-primary-foreground/70" : "text-muted-foreground"
          )}
        >
          {/* Translate button for customer messages */}
          {!isAgent && message.content && message.content !== "[Image]" && message.content !== "[Sticker]" && !translatedText && (
            <Button
              variant="ghost"
              size="sm"
              className="h-5 px-1 text-[10px] text-muted-foreground hover:text-primary"
              onClick={handleTranslate}
              disabled={isTranslating}
            >
              {isTranslating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Languages className="h-3 w-3" />
              )}
            </Button>
          )}
          {/* Show admin name for agent messages */}
          {isAgent && message.senderName && (
            <span className="text-[10px] mr-1">ส่งโดย {message.senderName}</span>
          )}
          <span className="text-[10px]">{formatTime(message.timestamp)}</span>
          {isAgent && (
            <>
              {message.status === "read" ? (
                <CheckCheck className="h-3 w-3" />
              ) : message.status === "delivered" ? (
                <CheckCheck className="h-3 w-3 opacity-50" />
              ) : (
                <Check className="h-3 w-3 opacity-50" />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
