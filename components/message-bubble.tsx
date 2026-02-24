"use client"

import * as React from "react"
import { Check, CheckCheck, Languages, Loader2, FileText, CalendarDays } from "lucide-react"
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

export const MessageBubble = React.memo(function MessageBubble({
  message,
  showAvatar,
  customerName,
  customerAvatar,
  isGroupChat,
  onImageLoad,
}: MessageBubbleProps): React.ReactElement {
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

  // Detect document message pattern: [DOC:label:number:total:url]
  const docMatch = message.content?.match(/^\[DOC:(.+?):(.+?):(.+?):(.+?)\]$/)
  const isDocMessage = !!docMatch
  // Also detect old format: starts with 📄 and contains a URL
  const oldDocMatchResult = !isDocMessage ? message.content?.match(/^📄\s+(.+?)\s+(\S+)\n[\s\S]*?ยอดรวม:\s+(.+?)\s+บาท[\s\S]*?(https?:\/\/\S+)/) : null
  const isOldDocMessage = !!oldDocMatchResult

  // Detect booking message pattern: [BOOKING:title:date:time:status]
  const bookingMatch = message.content?.match(/^\[BOOKING:(.+?):(.+?):(.+?):(.+?)\]$/)
  const isBookingMessage = !!bookingMatch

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
        {isBookingMessage ? (
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl p-3",
              isAgent
                ? "bg-primary-foreground/10"
                : "bg-background/60"
            )}
          >
            <div className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              isAgent ? "bg-green-500/20" : "bg-green-500/10"
            )}>
              <CalendarDays className={cn("h-5 w-5", isAgent ? "text-green-300" : "text-green-600")} />
            </div>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-medium truncate", isAgent ? "text-primary-foreground" : "text-foreground")}>
                {bookingMatch![1]}
              </p>
              <p className={cn("text-xs", isAgent ? "text-primary-foreground/70" : "text-muted-foreground")}>
                {bookingMatch![2]} เวลา {bookingMatch![3]}
              </p>
            </div>
          </div>
        ) : (isDocMessage || isOldDocMessage) ? (
          <a
            href={isDocMessage ? docMatch![4] : oldDocMatchResult![4]}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "flex items-center gap-3 rounded-xl p-3 no-underline transition-colors",
              isAgent
                ? "bg-primary-foreground/10 hover:bg-primary-foreground/20"
                : "bg-background/60 hover:bg-background/80"
            )}
          >
            <div className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              isAgent ? "bg-primary-foreground/20" : "bg-primary/10"
            )}>
              <FileText className={cn("h-5 w-5", isAgent ? "text-primary-foreground" : "text-primary")} />
            </div>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-medium truncate", isAgent ? "text-primary-foreground" : "text-foreground")}>
                {isDocMessage ? `${docMatch![1]} ${docMatch![2]}` : `${oldDocMatchResult![1]} ${oldDocMatchResult![2]}`}
              </p>
              <p className={cn("text-xs", isAgent ? "text-primary-foreground/70" : "text-muted-foreground")}>
                ยอดรวม: {isDocMessage ? docMatch![3] : oldDocMatchResult![3]} บาท
              </p>
            </div>
          </a>
        ) : message.content && message.content !== "[Image]" && message.content !== "[Sticker]" && (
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
})
