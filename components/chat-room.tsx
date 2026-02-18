"use client"

import * as React from "react"
import { Send, Paperclip, Smile, MoreVertical, Phone, Video, Loader2, ArrowLeft, Sparkles, Mic, MicOff, Languages, Bot, ShoppingCart, UserCircle, Pencil, Check, X, FileText, MessageSquare, Facebook, Store, CalendarDays, Stethoscope } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { MessageBubble } from "@/components/message-bubble"
import { QuickReplySelector } from "@/components/quick-reply-selector"
import { useInboxStore, type Conversation, type Message } from "@/store/inbox.store"
import { inboxApi, tagApi, paymentStatusApi, type Tag, type PaymentStatus, type CustomerInfo } from "@/lib/api"
import { ConversationTagSelector } from "@/components/conversation-tag-selector"
import { CustomerInfoPanel } from "@/components/customer-info-panel"
import { PatientInfoPanel } from "@/components/patient-info-panel"
import { SpaCustomerPanel } from "@/components/spa-customer-panel"
import { CreateDocumentDialog } from "@/components/create-document-dialog"
import { ChatBookingDialog } from "@/components/chat-booking-dialog"
import { toast } from "sonner"
import { getSocket, SocketEvents } from "@/lib/socket"
import { useIsMobile } from "@/hooks/use-mobile"

interface ChatRoomProps {
  conversation: Conversation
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

export function ChatRoom({ conversation }: ChatRoomProps) {
  const [message, setMessage] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)
  const [isLoadingMessages, setIsLoadingMessages] = React.useState(false)
  const [isSummarizing, setIsSummarizing] = React.useState(false)
  const [lastTypingTime, setLastTypingTime] = React.useState<number>(0)
  const [isUploading, setIsUploading] = React.useState(false)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [isListening, setIsListening] = React.useState(false)
  const recognitionRef = React.useRef<SpeechRecognition | null>(null)
  const [isTranslating, setIsTranslating] = React.useState(false)
  const [targetLang, setTargetLang] = React.useState<string>("en")
  const [botEnabled, setBotEnabled] = React.useState(conversation.botEnabled || false)
  const [isTogglingBot, setIsTogglingBot] = React.useState(false)
  const [aiEnabled, setAiEnabled] = React.useState(conversation.aiAutoReplyEnabled || false)
  const [isTogglingAI, setIsTogglingAI] = React.useState(false)
  const [paymentStatus, setPaymentStatus] = React.useState<PaymentStatus | null>(null)
  const [isTogglingPayment, setIsTogglingPayment] = React.useState(false)
  const [isEditingName, setIsEditingName] = React.useState(false)
  const [editName, setEditName] = React.useState(conversation.customName || "")
  const nameInputRef = React.useRef<HTMLInputElement>(null)
  const [showCustomerInfo, setShowCustomerInfo] = React.useState(false)
  const [showDocumentDialog, setShowDocumentDialog] = React.useState(false)
  const [customerInfoForDoc, setCustomerInfoForDoc] = React.useState<{phone: string; email: string; address: string}>({phone: "", email: "", address: ""})
  const [showBookingDialog, setShowBookingDialog] = React.useState(false)
  const [showPatientInfo, setShowPatientInfo] = React.useState(false)
  const [showSpaInfo, setShowSpaInfo] = React.useState(false)
  const [showProfileDialog, setShowProfileDialog] = React.useState(false)
  const [profileCustomerInfo, setProfileCustomerInfo] = React.useState<CustomerInfo | null>(null)
  const [isLoadingProfile, setIsLoadingProfile] = React.useState(false)

  const { setSelectedConversation, updateConversation } = useInboxStore()
  const isMobile = useIsMobile()

  const [messages, setMessages] = React.useState<Message[]>([])
  const [conversationTags, setConversationTags] = React.useState<Array<{id: string; name: string; color: string}>>(
    conversation.tags || []
  )
  const messagesRef = React.useRef<Message[]>([])
  
  // Keep ref in sync with state for WebSocket handler
  React.useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  // Sync tags from conversation prop when it changes
  React.useEffect(() => {
    setConversationTags(conversation.tags || [])
  }, [conversation.id, conversation.tags])

  // Sync botEnabled when conversation changes
  React.useEffect(() => {
    setBotEnabled(conversation.botEnabled || false)
  }, [conversation.id, conversation.botEnabled])

  // Sync aiEnabled when conversation changes
  React.useEffect(() => {
    setAiEnabled(conversation.aiAutoReplyEnabled || false)
  }, [conversation.id, conversation.aiAutoReplyEnabled])

  // Sync editName when conversation changes
  React.useEffect(() => {
    setEditName(conversation.customName || "")
    setIsEditingName(false)
  }, [conversation.id, conversation.customName])

  // Fetch payment status for LINE conversations
  React.useEffect(() => {
    if (conversation.platform === "line" && conversation.lineAccountId) {
      paymentStatusApi.get(conversation.id).then((res) => {
        if (res.data) setPaymentStatus(res.data)
        else setPaymentStatus(null)
      })
    } else {
      setPaymentStatus(null)
    }
  }, [conversation.id, conversation.platform, conversation.lineAccountId])

  const handleToggleBot = async () => {
    setIsTogglingBot(true)
    const newEnabled = !botEnabled
    const response = await inboxApi.toggleBot(conversation.id, newEnabled)
    if (response.error) {
      toast.error("เปลี่ยนสถานะบอทไม่สำเร็จ")
    } else {
      setBotEnabled(newEnabled)
      updateConversation(conversation.id, { botEnabled: newEnabled })
      toast.success(newEnabled ? "เปิดบอทตอบอัตโนมัติแล้ว" : "ปิดบอทตอบอัตโนมัติแล้ว")
    }
    setIsTogglingBot(false)
  }

  const handleToggleAI = async () => {
    setIsTogglingAI(true)
    const newEnabled = !aiEnabled
    const response = await inboxApi.toggleAI(conversation.id, newEnabled)
    if (response.error) {
      toast.error("เปลี่ยนสถานะ AI ไม่สำเร็จ")
    } else {
      setAiEnabled(newEnabled)
      updateConversation(conversation.id, { aiAutoReplyEnabled: newEnabled })
      toast.success(newEnabled ? "เปิด AI ตอบอัตโนมัติแล้ว" : "ปิด AI ตอบอัตโนมัติแล้ว")
    }
    setIsTogglingAI(false)
  }

  const handleSaveCustomName = async () => {
    const trimmed = editName.trim()
    const res = await inboxApi.updateCustomName(conversation.id, trimmed)
    if (res.error) {
      toast.error("เปลี่ยนชื่อไม่สำเร็จ")
    } else {
      updateConversation(conversation.id, { customName: trimmed })
      toast.success(trimmed ? "เปลี่ยนชื่อสำเร็จ" : "ลบชื่อที่ตั้งเองแล้ว")
    }
    setIsEditingName(false)
  }

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault()
      handleSaveCustomName()
    } else if (e.key === "Escape") {
      setEditName(conversation.customName || "")
      setIsEditingName(false)
    }
  }

  const handleTogglePayment = async () => {
    if (!conversation.lineAccountId) return
    setIsTogglingPayment(true)
    const newStatus = paymentStatus?.paymentStatus === "paid" ? "pending" : "paid"
    const res = await paymentStatusApi.set(conversation.id, newStatus, conversation.lineAccountId)
    if (res.error) {
      toast.error(res.error)
    } else {
      const updated = await paymentStatusApi.get(conversation.id)
      if (updated.data) setPaymentStatus(updated.data)
      toast.success(newStatus === "paid" ? "บันทึกว่าซื้อแล้ว" : "เปลี่ยนเป็นยังไม่ซื้อ — ระบบจะ push ตาม flow")
    }
    setIsTogglingPayment(false)
  }

  // Handle tags change and sync to store
  const handleTagsChange = React.useCallback((newTags: Array<{id: string; name: string; color: string}>) => {
    setConversationTags(newTags)
    updateConversation(conversation.id, { tags: newTags })
  }, [conversation.id, updateConversation])

  const handleViewProfile = async () => {
    setShowProfileDialog(true)
    setIsLoadingProfile(true)
    const res = await inboxApi.getCustomerInfo(conversation.id)
    if (res.data) {
      setProfileCustomerInfo(res.data)
    } else {
      setProfileCustomerInfo(null)
    }
    setIsLoadingProfile(false)
  }

  const getPlatformLabel = (platform: string) => {
    const labels: Record<string, string> = {
      line: "LINE",
      whatsapp: "WhatsApp",
      facebook: "Facebook Messenger",
      tiktokshop: "TikTok Shop",
      telegram: "Telegram",
    }
    return labels[platform] || platform
  }

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case "line": return <MessageSquare className="h-4 w-4" />
      case "facebook": return <Facebook className="h-4 w-4" />
      case "tiktokshop": return <Store className="h-4 w-4" />
      case "telegram": return <Send className="h-4 w-4" />
      default: return <MessageSquare className="h-4 w-4" />
    }
  }

  const getChannelName = () => {
    return conversation.lineAccountName || conversation.facebookPageName || conversation.whatsappAccountName || conversation.telegramAccountName || conversation.tiktokShopAccountName || "-"
  }

  const handleAISummarize = async () => {
    if (isSummarizing) return
    setIsSummarizing(true)
    const toastId = toast.loading("AI กำลังอ่านแชทและสรุปคำสั่งซื้อ...")

    try {
      const response = await inboxApi.summarizeOrder(conversation.id)
      if (response.data?.summary) {
        setMessage(response.data.summary)
        toast.success("สรุปคำสั่งซื้อเรียบร้อยแล้ว", { id: toastId })
      } else {
        toast.error(response.error || "สรุปคำสั่งซื้อไม่สำเร็จ", { id: toastId })
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อ AI", { id: toastId })
    } finally {
      setIsSummarizing(false)
    }
  }

  // Voice-to-text (Speech Recognition) for Thai
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error("เบราว์เซอร์ไม่รองรับ Speech Recognition")
      return
    }

    const SpeechRecognitionAPI = (window as Window).SpeechRecognition || (window as Window).webkitSpeechRecognition
    const recognition = new SpeechRecognitionAPI()
    
    recognition.lang = 'th-TH'
    recognition.continuous = true
    recognition.interimResults = true

    recognition.onstart = () => {
      setIsListening(true)
      toast.info("กำลังฟัง... พูดได้เลย")
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let finalTranscript = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript
        }
      }
      if (finalTranscript) {
        setMessage(prev => prev + finalTranscript)
      }
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      console.error('Speech recognition error:', event.error)
      setIsListening(false)
      if (event.error === 'no-speech') {
        toast.error("ไม่ได้ยินเสียง ลองพูดอีกครั้ง")
      } else if (event.error === 'not-allowed') {
        toast.error("กรุณาอนุญาตการใช้ไมโครโฟน")
      } else {
        toast.error("เกิดข้อผิดพลาด: " + event.error)
      }
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
      toast.success("หยุดฟังแล้ว")
    }
  }

  // Translate message before sending
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"
  
  const handleTranslateMessage = async (lang: string) => {
    if (!message.trim()) {
      toast.error("กรุณาพิมพ์ข้อความก่อน")
      return
    }
    
    setIsTranslating(true)
    try {
      const response = await fetch(`${API_URL}/api/translate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          text: message,
          targetLang: lang,
        }),
      })
      
      if (!response.ok) throw new Error("Translation failed")
      
      const data = await response.json()
      setMessage(data.translatedText)
      toast.success("แปลภาษาสำเร็จ")
    } catch (error) {
      toast.error("แปลภาษาไม่สำเร็จ")
    } finally {
      setIsTranslating(false)
    }
  }

  // Fetch messages when conversation changes
  React.useEffect(() => {
    const fetchMessages = async () => {
      setIsLoadingMessages(true)
      const response = await inboxApi.getMessages(conversation.id)
      if (response.data?.messages) {
        const msgs = response.data.messages.map((m) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        })) as Message[]
        setMessages(msgs)
      }
      setIsLoadingMessages(false)
    }
    fetchMessages()

    // Mark as read
    inboxApi.markAsRead(conversation.id)

    // Listen for new messages via WebSocket (only for customer messages)
    const ws = getSocket()
    const handleNewMessage = (data: unknown) => {
      console.log("[ChatRoom] handleNewMessage called with:", data)
      const payload = data as { conversationId: string; message: Message }
      
      // Add customer messages and bot auto-reply messages from WebSocket
      // Agent messages typed by human are added via optimistic update, but bot replies come via WebSocket
      if (payload.conversationId === conversation.id) {
        const newMessage = {
          ...payload.message,
          timestamp: new Date(payload.message.timestamp),
        }
        
        // Use functional update with ref check for deduplication
        setMessages((prev) => {
          // Deduplicate: check if message already exists by ID
          if (prev.some(m => m.id === payload.message.id)) {
            console.log("[ChatRoom] Message already exists, skipping:", payload.message.id)
            return prev
          }
          // If agent message from WebSocket, check for temp optimistic message with same content
          if (newMessage.sender === "agent") {
            const tempIdx = prev.findIndex(m => m.id.startsWith("temp-") && m.content === newMessage.content)
            if (tempIdx !== -1) {
              console.log("[ChatRoom] Replacing temp message with real:", payload.message.id)
              const updated = [...prev]
              updated[tempIdx] = newMessage
              return updated
            }
          }
          console.log("[ChatRoom] Adding new message:", payload.message.id)
          return [...prev, newMessage]
        })
      }
    }

    const unsubscribe = ws.on(SocketEvents.NEW_MESSAGE, handleNewMessage)
    ws.connect().catch(console.error)

    return () => {
      unsubscribe()
    }
  }, [conversation.id])

  // Auto-scroll to bottom when new messages arrive
  React.useEffect(() => {
    if (scrollRef.current && messages.length > 0) {
      requestAnimationFrame(() => {
        if (scrollRef.current) {
          const viewport = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement
          if (viewport) {
            viewport.scrollTop = viewport.scrollHeight
          }
        }
      })
    }
  }, [messages])

  const handleSend = async () => {
    if (!message.trim() || isSending) return

    const content = message.trim()
    setMessage("")
    setIsSending(true)
    // Reset textarea height
    const textarea = document.querySelector('textarea[placeholder="Type a message..."]') as HTMLTextAreaElement
    if (textarea) textarea.style.height = "36px"

    // Optimistic update
    const tempMessage: Message = {
      id: "temp-" + Date.now(),
      conversationId: conversation.id,
      content,
      sender: "agent",
      timestamp: new Date(),
      status: "sent",
    }
    setMessages((prev) => [...prev, tempMessage])

    // Send via API - use platform from conversation
    const response = await inboxApi.sendMessage(conversation.id, content, conversation.platform)

    if (response.error) {
      toast.error("ส่งข้อความไม่สำเร็จ: " + response.error)
    }

    setIsSending(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
      // Keep focus on input for mobile
      const input = e.currentTarget
      setTimeout(() => {
        input.focus()
      }, 10)
    }
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("กรุณาเลือกไฟล์รูปภาพเท่านั้น")
      return
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error("ไฟล์ใหญ่เกินไป (สูงสุด 10MB)")
      return
    }

    setIsUploading(true)

    // Upload image
    const uploadResponse = await inboxApi.uploadImage(file)
    if (uploadResponse.error) {
      toast.error("อัพโหลดรูปภาพไม่สำเร็จ: " + uploadResponse.error)
      setIsUploading(false)
      return
    }

    const imageUrl = uploadResponse.data?.url
    if (!imageUrl) {
      toast.error("อัพโหลดรูปภาพไม่สำเร็จ")
      setIsUploading(false)
      return
    }

    // Optimistic update
    const tempMessage: Message = {
      id: "temp-" + Date.now(),
      conversationId: conversation.id,
      content: "[Image]",
      imageUrl,
      sender: "agent",
      timestamp: new Date(),
      status: "sent",
    }
    setMessages((prev) => [...prev, tempMessage])

    // Send via API
    const response = await inboxApi.sendMessage(conversation.id, "", conversation.platform, imageUrl)

    if (response.error) {
      toast.error("ส่งรูปภาพไม่สำเร็จ: " + response.error)
    } else {
      toast.success("ส่งรูปภาพสำเร็จ")
    }

    setIsUploading(false)
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  return (
    <div className="flex h-full">
    <div className="flex h-full flex-col flex-1 min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isMobile && (
            <Button
              variant="ghost"
              size="icon"
              className="-ml-2 h-8 w-8 shrink-0"
              onClick={() => setSelectedConversation(null)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Avatar className="h-10 w-10 shrink-0">
            <AvatarImage src={conversation.customerAvatar} />
            <AvatarFallback>{getInitials(conversation.customerName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            {isEditingName ? (
              <div className="flex items-center gap-1">
                <Input
                  ref={nameInputRef}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={handleNameKeyDown}
                  onBlur={handleSaveCustomName}
                  className="h-7 text-sm font-semibold w-40"
                  placeholder="ตั้งชื่อลูกค้า..."
                  autoFocus
                />
              </div>
            ) : (
              <div className="flex items-center gap-1 group cursor-pointer" onClick={() => { setIsEditingName(true); setTimeout(() => nameInputRef.current?.focus(), 50) }}>
                <h2 className="font-semibold truncate">
                  {conversation.customName || conversation.customerName}
                </h2>
                <Pencil className="h-3 w-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
              </div>
            )}
            {conversation.customName && conversation.customName !== conversation.customerName && (
              <p className="text-[11px] text-muted-foreground truncate">{conversation.customerName}</p>
            )}
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="h-5 text-xs">
                {conversation.lineAccountName || conversation.facebookPageName || conversation.whatsappAccountName || conversation.telegramAccountName || conversation.tiktokShopAccountName}
              </Badge>
              {conversationTags.slice(0, 3).map((tag) => (
                <span
                  key={tag.id}
                  className="text-[10px] px-1.5 py-0.5 rounded"
                  style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                >
                  {tag.name}
                </span>
              ))}
              {conversationTags.length > 3 && (
                <span className="text-[10px] text-muted-foreground">+{conversationTags.length - 3}</span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <ConversationTagSelector
            conversationId={conversation.id}
            currentTags={conversationTags}
            onTagsChange={handleTagsChange}
          />
          <Button
            variant={botEnabled ? "default" : "ghost"}
            size="icon"
            className={`h-8 w-8 ${botEnabled ? "bg-green-600 hover:bg-green-700 text-white" : ""}`}
            onClick={handleToggleBot}
            disabled={isTogglingBot}
            title={botEnabled ? "ปิดบอทตอบอัตโนมัติ" : "เปิดบอทตอบอัตโนมัติ"}
          >
            {isTogglingBot ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant={aiEnabled ? "default" : "ghost"}
            size="icon"
            className={`h-8 w-8 ${aiEnabled ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}`}
            onClick={handleToggleAI}
            disabled={isTogglingAI}
            title={aiEnabled ? "ปิด AI ตอบอัตโนมัติ" : "เปิด AI ตอบอัตโนมัติ"}
          >
            {isTogglingAI ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </Button>
          {conversation.platform === "line" && conversation.lineAccountId && (
            <Button
              variant={paymentStatus?.paymentStatus === "paid" ? "default" : "ghost"}
              size="icon"
              className={`h-8 w-8 hidden sm:inline-flex ${paymentStatus?.paymentStatus === "paid" ? "bg-green-600 hover:bg-green-700 text-white" : paymentStatus?.paymentStatus === "pending" ? "bg-yellow-500 hover:bg-yellow-600 text-white" : ""}`}
              onClick={handleTogglePayment}
              disabled={isTogglingPayment}
              title={paymentStatus?.paymentStatus === "paid" ? "ซื้อแล้ว (กดเพื่อเปลี่ยน)" : "ยังไม่ซื้อ (กดเพื่อบันทึกว่าซื้อแล้ว)"}
            >
              {isTogglingPayment ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hidden sm:inline-flex"
            onClick={async () => {
              const res = await inboxApi.getCustomerInfo(conversation.id)
              if (res.data) {
                setCustomerInfoForDoc({ phone: res.data.phone || "", email: res.data.email || "", address: res.data.address || "" })
              } else {
                setCustomerInfoForDoc({ phone: "", email: "", address: "" })
              }
              setShowDocumentDialog(true)
            }}
            title="สร้างเอกสาร (ใบเสนอราคา/ใบเรียกเก็บเงิน/ใบเสร็จ)"
          >
            <FileText className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 hidden sm:inline-flex"
            onClick={() => setShowBookingDialog(true)}
            title="การจอง"
          >
            <CalendarDays className="h-4 w-4" />
          </Button>
          <Button
            variant={showPatientInfo ? "default" : "ghost"}
            size="icon"
            className={`h-8 w-8 hidden sm:inline-flex ${showPatientInfo ? "bg-green-600 hover:bg-green-700 text-white" : ""}`}
            onClick={() => { setShowPatientInfo(!showPatientInfo); if (!showPatientInfo) { setShowCustomerInfo(false); setShowSpaInfo(false) } }}
            title={showPatientInfo ? "ปิดข้อมูลคนไข้" : "ดูข้อมูลคนไข้"}
          >
            <Stethoscope className="h-4 w-4" />
          </Button>
          <Button
            variant={showSpaInfo ? "default" : "ghost"}
            size="icon"
            className={`h-8 w-8 hidden sm:inline-flex ${showSpaInfo ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}`}
            onClick={() => { setShowSpaInfo(!showSpaInfo); if (!showSpaInfo) { setShowCustomerInfo(false); setShowPatientInfo(false) } }}
            title={showSpaInfo ? "ปิดข้อมูลสปา" : "ดูข้อมูลสปา"}
          >
            <Sparkles className="h-4 w-4" />
          </Button>
          <Button
            variant={showCustomerInfo ? "default" : "ghost"}
            size="icon"
            className={`h-8 w-8 hidden sm:inline-flex ${showCustomerInfo ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}`}
            onClick={() => { setShowCustomerInfo(!showCustomerInfo); if (!showCustomerInfo) { setShowPatientInfo(false); setShowSpaInfo(false) } }}
            title={showCustomerInfo ? "ปิดข้อมูลลูกค้า" : "ดูข้อมูลลูกค้า"}
          >
            <UserCircle className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden sm:inline-flex">
            <Phone className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 hidden sm:inline-flex">
            <Video className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* Mobile-only menu items */}
              {conversation.platform === "line" && conversation.lineAccountId && (
                <DropdownMenuItem className="sm:hidden" onClick={handleTogglePayment} disabled={isTogglingPayment}>
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  {paymentStatus?.paymentStatus === "paid" ? "ซื้อแล้ว" : "บันทึกว่าซื้อแล้ว"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                className="sm:hidden"
                onClick={async () => {
                  const res = await inboxApi.getCustomerInfo(conversation.id)
                  if (res.data) {
                    setCustomerInfoForDoc({ phone: res.data.phone || "", email: res.data.email || "", address: res.data.address || "" })
                  } else {
                    setCustomerInfoForDoc({ phone: "", email: "", address: "" })
                  }
                  setShowDocumentDialog(true)
                }}
              >
                <FileText className="h-4 w-4 mr-2" />
                สร้างเอกสาร
              </DropdownMenuItem>
              <DropdownMenuItem className="sm:hidden" onClick={() => setShowBookingDialog(true)}>
                <CalendarDays className="h-4 w-4 mr-2" />
                การจอง
              </DropdownMenuItem>
              <DropdownMenuItem className="sm:hidden" onClick={() => setShowCustomerInfo(!showCustomerInfo)}>
                <UserCircle className="h-4 w-4 mr-2" />
                {showCustomerInfo ? "ปิดข้อมูลลูกค้า" : "ดูข้อมูลลูกค้า"}
              </DropdownMenuItem>
              <DropdownMenuSeparator className="sm:hidden" />
              <DropdownMenuItem onClick={handleViewProfile}>
                <UserCircle className="h-4 w-4 mr-2" />
                ดูโปรไฟล์
              </DropdownMenuItem>
              <DropdownMenuItem>Mark as Resolved</DropdownMenuItem>
              <DropdownMenuItem>Assign to Agent</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive">Block User</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea ref={scrollRef} className="flex-1 p-4 overflow-hidden">
        <div className="space-y-4">
          {isLoadingMessages && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {messages.map((msg, index) => {
            // For group chats, show avatar when sender changes (by name, not just type)
            const prevMsg = index > 0 ? messages[index - 1] : null
            const showAvatar = conversation.isGroup
              ? index === 0 || 
                prevMsg?.sender !== msg.sender || 
                prevMsg?.senderName !== msg.senderName
              : index === 0 || prevMsg?.sender !== msg.sender

            return (
              <MessageBubble
                key={msg.id}
                message={msg}
                showAvatar={showAvatar}
                customerName={conversation.customerName}
                customerAvatar={conversation.customerAvatar}
                isGroupChat={conversation.isGroup}
                onImageLoad={() => {
                  if (scrollRef.current) {
                    const viewport = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]') as HTMLElement
                    if (viewport) {
                      viewport.scrollTop = viewport.scrollHeight
                    }
                  }
                }}
              />
            )
          })}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="border-t p-4">
        <div className="flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageUpload}
            accept="image/*"
            className="hidden"
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Paperclip className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 text-amber-500 hover:text-amber-600 hover:bg-amber-50"
            onClick={handleAISummarize}
            disabled={isSummarizing}
            title="AI สรุปคำสั่งซื้อ"
          >
            {isSummarizing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0">
            <Smile className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={`h-9 w-9 shrink-0 ${isListening ? 'text-red-500 bg-red-50 animate-pulse' : ''}`}
            onClick={isListening ? stopListening : startListening}
            title={isListening ? "หยุดฟัง" : "พูดเพื่อพิมพ์"}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          {/* Translate dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className={`h-9 w-9 shrink-0 ${isTranslating ? 'animate-pulse' : ''}`}
                disabled={isTranslating || !message.trim()}
                title="แปลข้อความ"
              >
                {isTranslating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Languages className="h-4 w-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => handleTranslateMessage("en")}>
                🇬🇧 English
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("ne")}>
                🇳🇵 नेपाली (Nepali)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("my")}>
                🇲🇲 မြန်မာ (Myanmar)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("km")}>
                🇰🇭 ខ្មែរ (Khmer)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("lo")}>
                🇱🇦 ລາວ (Lao)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("vi")}>
                🇻🇳 Tiếng Việt
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("zh")}>
                🇨🇳 中文
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("ja")}>
                🇯🇵 日本語
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleTranslateMessage("ko")}>
                🇰🇷 한국어
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {conversation.platform === "line" && conversation.lineAccountId && (
            <QuickReplySelector
              lineAccountId={conversation.lineAccountId}
              onSelect={(content) => setMessage(content)}
              disabled={isSending || isUploading}
            />
          )}
          <textarea
            placeholder="Type a message..."
            value={message}
            onChange={(e) => {
              setMessage(e.target.value)
              // Auto-resize textarea
              e.target.style.height = "auto"
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px"
              // Send typing indicator every 4 seconds while typing
              const now = Date.now()
              if (e.target.value.length > 0 && now - lastTypingTime > 4000) {
                setLastTypingTime(now)
                inboxApi.sendTypingIndicator(conversation.id).catch(() => {
                  // Ignore errors for typing indicator
                })
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            rows={1}
            className="flex-1 resize-none overflow-y-auto rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            style={{ maxHeight: "120px", minHeight: "36px" }}
          />
          <Button
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={handleSend}
            disabled={!message.trim() || isSending}
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
    {/* Patient Info Sidebar */}
    {showPatientInfo && !isMobile && (
      <div className="w-[300px] shrink-0">
        <PatientInfoPanel conversation={conversation} />
      </div>
    )}
    {/* Spa Info Sidebar */}
    {showSpaInfo && !isMobile && (
      <div className="w-[300px] shrink-0">
        <SpaCustomerPanel conversation={conversation} />
      </div>
    )}
    {/* Customer Info Sidebar */}
    {showCustomerInfo && !isMobile && (
      <div className="w-[300px] shrink-0">
        <CustomerInfoPanel conversation={conversation} />
      </div>
    )}

    {/* View Profile Dialog */}
    <Dialog open={showProfileDialog} onOpenChange={setShowProfileDialog}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>โปรไฟล์ลูกค้า</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Avatar & Name */}
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={conversation.customerAvatar} />
              <AvatarFallback className="text-lg">{getInitials(conversation.customerName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h3 className="font-semibold text-lg truncate">
                {conversation.customName || conversation.customerName}
              </h3>
              {conversation.customName && conversation.customName !== conversation.customerName && (
                <p className="text-sm text-muted-foreground truncate">{conversation.customerName}</p>
              )}
              <Badge variant="outline" className="mt-1">
                {conversation.status === "open" ? "เปิดอยู่" : conversation.status === "closed" ? "ปิดแล้ว" : "รอดำเนินการ"}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Channel Info */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground">ช่องทางการติดต่อ</h4>
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/10 text-primary">
                {getPlatformIcon(conversation.platform)}
              </div>
              <div className="min-w-0">
                <p className="font-medium">{getPlatformLabel(conversation.platform)}</p>
                <p className="text-sm text-muted-foreground truncate">{getChannelName()}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Customer Details */}
          <div className="space-y-2">
            <h4 className="text-sm font-semibold text-muted-foreground">ข้อมูลลูกค้า</h4>
            {isLoadingProfile ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : profileCustomerInfo ? (
              <div className="space-y-2 text-sm">
                {profileCustomerInfo.phone && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">เบอร์โทร</span>
                    <span className="font-medium">{profileCustomerInfo.phone}</span>
                  </div>
                )}
                {profileCustomerInfo.email && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">อีเมล</span>
                    <span className="font-medium">{profileCustomerInfo.email}</span>
                  </div>
                )}
                {profileCustomerInfo.address && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ที่อยู่</span>
                    <span className="font-medium text-right max-w-[200px]">{profileCustomerInfo.address}</span>
                  </div>
                )}
                {profileCustomerInfo.notes && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">หมายเหตุ</span>
                    <span className="font-medium text-right max-w-[200px]">{profileCustomerInfo.notes}</span>
                  </div>
                )}
                {!profileCustomerInfo.phone && !profileCustomerInfo.email && !profileCustomerInfo.address && !profileCustomerInfo.notes && (
                  <p className="text-muted-foreground text-center py-2">ยังไม่มีข้อมูลลูกค้า</p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-2 text-sm">ยังไม่มีข้อมูลลูกค้า</p>
            )}
          </div>

          {/* Tags */}
          {conversationTags.length > 0 && (
            <>
              <Separator />
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground">แท็ก</h4>
                <div className="flex flex-wrap gap-1.5">
                  {conversationTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="text-xs px-2 py-1 rounded-full"
                      style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Customer ID */}
          <Separator />
          <div className="text-xs text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>Customer ID</span>
              <span className="font-mono">{conversation.customerId}</span>
            </div>
            <div className="flex justify-between">
              <span>Conversation ID</span>
              <span className="font-mono">{conversation.id.slice(0, 8)}...</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    {/* Create Document Dialog */}
    <CreateDocumentDialog
      open={showDocumentDialog}
      onOpenChange={setShowDocumentDialog}
      customerName={conversation.customName || conversation.customerName}
      customerPhone={customerInfoForDoc.phone}
      customerEmail={customerInfoForDoc.email}
      customerAddress={customerInfoForDoc.address}
      conversationId={conversation.id}
      platform={conversation.platform}
      onMessageSent={(content) => {
        const tempMessage: Message = {
          id: "temp-" + Date.now(),
          conversationId: conversation.id,
          content,
          sender: "agent",
          timestamp: new Date(),
          status: "sent",
        }
        setMessages((prev) => [...prev, tempMessage])
      }}
    />

    {/* Chat Booking Dialog */}
    <ChatBookingDialog
      open={showBookingDialog}
      onOpenChange={setShowBookingDialog}
      conversationId={conversation.id}
      customerName={conversation.customName || conversation.customerName}
      platform={conversation.platform}
      channelName={conversation.lineAccountName || conversation.facebookPageName || conversation.whatsappAccountName || conversation.telegramAccountName || ""}
      onBookingCreated={(content) => {
        const tempMessage: Message = {
          id: "temp-" + Date.now(),
          conversationId: conversation.id,
          content,
          sender: "agent",
          timestamp: new Date(),
          status: "sent",
        }
        setMessages((prev) => [...prev, tempMessage])
        // Send via API
        inboxApi.sendMessage(conversation.id, content, conversation.platform)
      }}
    />
    </div>
  )
}
