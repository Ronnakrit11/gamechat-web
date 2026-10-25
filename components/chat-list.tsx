"use client"

import * as React from "react"
import { Search, MessageSquare, Clock, CheckCheck, Circle, Filter, Plus, X, Users, Instagram } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { Conversation } from "@/store/inbox.store"
import { tagApi, type LineAccount, type FacebookPage, type Tag } from "@/lib/api"
import { toast } from "sonner"

interface ChatListProps {
  conversations: Conversation[]
  selectedId?: string
  onSelect: (conversation: Conversation) => void
  lineAccounts?: LineAccount[]
  facebookPages?: FacebookPage[]
  tags?: Tag[]
  onTagsChange?: () => void
}

function formatTime(date?: Date): string {
  if (!date) return ""
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return "now"
  if (minutes < 60) return `${minutes}m`
  if (hours < 24) return `${hours}h`
  if (days < 7) return `${days}d`
  return date.toLocaleDateString("th-TH", { day: "numeric", month: "short" })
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

export function ChatList({ conversations, selectedId, onSelect, lineAccounts = [], facebookPages = [], tags = [], onTagsChange }: ChatListProps) {
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<string>("all") // "all", "unread", or tag ID
  const [selectedLineOaId, setSelectedLineOaId] = React.useState("all")
  const [selectedFbPageId, setSelectedFbPageId] = React.useState("all")
  const [selectedPlatform, setSelectedPlatform] = React.useState("all") // "all", "line", "facebook", "whatsapp", "tiktokshop", "telegram"
  const [isCreateTagOpen, setIsCreateTagOpen] = React.useState(false)
  const [newTagName, setNewTagName] = React.useState("")
  const [newTagColor, setNewTagColor] = React.useState("#6366f1")
  const [isCreatingTag, setIsCreatingTag] = React.useState(false)

  const tagColors = [
    "#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f97316",
    "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6"
  ]

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return
    setIsCreatingTag(true)
    try {
      const response = await tagApi.create({ name: newTagName.trim(), color: newTagColor })
      if (response.error) {
        toast.error(response.error)
      } else {
        toast.success("สร้าง Tag สำเร็จ")
        setNewTagName("")
        setIsCreateTagOpen(false)
        onTagsChange?.()
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด")
    } finally {
      setIsCreatingTag(false)
    }
  }

  const handleDeleteTag = async (tagId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm("ต้องการลบ Tag นี้?")) return
    try {
      const response = await tagApi.delete(tagId)
      if (response.error) {
        toast.error(response.error)
      } else {
        toast.success("ลบ Tag สำเร็จ")
        if (filter === tagId) setFilter("all")
        onTagsChange?.()
      }
    } catch {
      toast.error("เกิดข้อผิดพลาด")
    }
  }

  const displayedLineOas = React.useMemo(() => {
    if (lineAccounts && lineAccounts.length > 0) {
      return lineAccounts.map(acc => ({ id: acc.id, name: acc.name }))
    }
    const oas = new Map<string, string>()
    conversations.forEach((c) => {
      if (c.lineAccountId && c.lineAccountName) {
        oas.set(c.lineAccountId, c.lineAccountName)
      }
    })
    return Array.from(oas.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [conversations, lineAccounts])

  const displayedFbPages = React.useMemo(() => {
    if (facebookPages && facebookPages.length > 0) {
      return facebookPages.map(p => ({ id: p.id, name: p.name }))
    }
    const pages = new Map<string, string>()
    conversations.forEach((c) => {
      if (c.facebookPageId && c.facebookPageName) {
        pages.set(c.facebookPageId, c.facebookPageName)
      }
    })
    return Array.from(pages.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))
  }, [conversations, facebookPages])

  const filteredConversations = React.useMemo(() => {
    const searchLower = search.toLowerCase()
    return conversations
      .filter((conv) => {
        const matchesSearch =
          (conv.customName || "").toLowerCase().includes(searchLower) ||
          (conv.customerName || "").toLowerCase().includes(searchLower) ||
          (conv.lastMessage || "").toLowerCase().includes(searchLower)
        const matchesFilter =
          filter === "all" ||
          (filter === "unread" && conv.unreadCount > 0) ||
          (conv.tags && conv.tags.some(t => t.id === filter))
        const matchesLineOa = selectedLineOaId === "all" || conv.lineAccountId === selectedLineOaId
        const matchesFbPage = selectedFbPageId === "all" || conv.facebookPageId === selectedFbPageId
        const matchesPlatform = selectedPlatform === "all" || conv.platform === selectedPlatform
        return matchesSearch && matchesFilter && matchesLineOa && matchesFbPage && matchesPlatform
      })
      .sort((a, b) => {
        const dateA = a.lastMessageAt instanceof Date ? a.lastMessageAt.getTime() : (a.lastMessageAt ? new Date(a.lastMessageAt as unknown as string).getTime() : 0)
        const dateB = b.lastMessageAt instanceof Date ? b.lastMessageAt.getTime() : (b.lastMessageAt ? new Date(b.lastMessageAt as unknown as string).getTime() : 0)
        return dateB - dateA
      })
  }, [conversations, search, filter, selectedLineOaId, selectedFbPageId, selectedPlatform])

  return (
    <div className="flex h-full flex-col bg-background border-r">
      {/* Compact Header */}
      <div className="p-2 space-y-2 border-b">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-muted/50 border-0"
          />
        </div>

        {/* Filter + Channels in one row */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'thin' }}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-7 px-2 text-xs shrink-0">
                <Filter className="h-3 w-3 mr-1" />
                {filter === "all" ? "All" : filter === "unread" ? "Unread" : tags.find(t => t.id === filter)?.name || "All"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-[300px] overflow-y-auto">
              <DropdownMenuItem onClick={() => setFilter("all")}>All</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFilter("unread")}>Unread</DropdownMenuItem>
              {tags.length > 0 && <DropdownMenuSeparator />}
              {tags.map((tag) => (
                <DropdownMenuItem key={tag.id} onClick={() => setFilter(tag.id)} className="flex items-center justify-between group">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tag.color }} />
                    <span>{tag.name}</span>
                  </div>
                  <button
                    onClick={(e) => handleDeleteTag(tag.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-destructive/20 rounded"
                  >
                    <X className="h-3 w-3 text-destructive" />
                  </button>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <Dialog open={isCreateTagOpen} onOpenChange={setIsCreateTagOpen}>
                <DialogTrigger asChild>
                  <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                    <Plus className="h-3 w-3 mr-2" />
                    สร้าง Tag ใหม่
                  </DropdownMenuItem>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[350px]">
                  <DialogHeader>
                    <DialogTitle>สร้าง Tag ใหม่</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <Input
                      placeholder="ชื่อ Tag"
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      {tagColors.map((color) => (
                        <button
                          key={color}
                          onClick={() => setNewTagColor(color)}
                          className={cn(
                            "w-6 h-6 rounded-full transition-transform",
                            newTagColor === color && "ring-2 ring-offset-2 ring-primary scale-110"
                          )}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <Button onClick={handleCreateTag} disabled={isCreatingTag || !newTagName.trim()} className="w-full">
                      {isCreatingTag ? "กำลังสร้าง..." : "สร้าง Tag"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="h-4 w-px bg-border shrink-0" />

          {/* Platform Filter */}
          <button
            onClick={() => setSelectedPlatform("all")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "all"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            All
          </button>
          <button
            onClick={() => setSelectedPlatform("line")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "line"
                ? "bg-green-500/20 text-green-700 dark:text-green-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            LINE
          </button>
          <button
            onClick={() => setSelectedPlatform("facebook")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "facebook"
                ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            Facebook
          </button>
          <button
            onClick={() => setSelectedPlatform("instagram")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "instagram"
                ? "bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            Instagram
          </button>
          <button
            onClick={() => setSelectedPlatform("whatsapp")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "whatsapp"
                ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            WhatsApp
          </button>
          <button
            onClick={() => setSelectedPlatform("tiktokshop")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "tiktokshop"
                ? "bg-pink-500/20 text-pink-700 dark:text-pink-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            TikTok
          </button>
          <button
            onClick={() => setSelectedPlatform("telegram")}
            className={cn(
              "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
              selectedPlatform === "telegram"
                ? "bg-sky-500/20 text-sky-700 dark:text-sky-400"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            )}
          >
            Telegram
          </button>
        </div>

        {/* LINE OA Filter - show only when LINE platform is selected */}
        {selectedPlatform === "line" && displayedLineOas.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'thin' }}>
            <button
              onClick={() => setSelectedLineOaId("all")}
              className={cn(
                "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
                selectedLineOaId === "all"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              ทั้งหมด
            </button>
            {displayedLineOas.map((oa) => (
              <button
                key={oa.id}
                onClick={() => setSelectedLineOaId(selectedLineOaId === oa.id ? "all" : oa.id)}
                className={cn(
                  "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors truncate max-w-[100px]",
                  selectedLineOaId === oa.id
                    ? "bg-green-500/20 text-green-700 dark:text-green-400"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {oa.name}
              </button>
            ))}
          </div>
        )}

        {/* Facebook Page Filter - show only when Facebook platform is selected */}
        {selectedPlatform === "facebook" && displayedFbPages.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'thin' }}>
            <button
              onClick={() => setSelectedFbPageId("all")}
              className={cn(
                "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors",
                selectedFbPageId === "all"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              ทั้งหมด
            </button>
            {displayedFbPages.map((page) => (
              <button
                key={page.id}
                onClick={() => setSelectedFbPageId(selectedFbPageId === page.id ? "all" : page.id)}
                className={cn(
                  "shrink-0 px-2 py-1 text-xs font-medium rounded transition-colors truncate max-w-[100px]",
                  selectedFbPageId === page.id
                    ? "bg-blue-500/20 text-blue-700 dark:text-blue-400"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                )}
              >
                {page.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        <div className="py-1">
          {filteredConversations.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => onSelect(conversation)}
              className={cn(
                "w-full flex items-center gap-2.5 px-2 py-2 text-left transition-colors",
                "hover:bg-muted/60",
                selectedId === conversation.id && "bg-primary/10"
              )}
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={conversation.customerAvatar} />
                  <AvatarFallback className="text-xs bg-muted">
                    {getInitials(conversation.customerName)}
                  </AvatarFallback>
                </Avatar>
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-background" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0 flex-1">
                    <span className={cn(
                      "text-sm font-medium truncate block",
                      conversation.unreadCount > 0 && "font-semibold"
                    )}>
                      {conversation.customName || conversation.customerName}
                    </span>
                    {conversation.customName && conversation.customName !== conversation.customerName && (
                      <span className="text-[10px] text-muted-foreground truncate block">
                        {conversation.customerName}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatTime(conversation.lastMessageAt)}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  <p className={cn(
                    "text-xs truncate",
                    conversation.unreadCount > 0 ? "text-foreground font-medium" : "text-muted-foreground"
                  )} style={{ maxWidth: (conversation.unreadCount ?? 0) > 0 ? 'calc(100% - 28px)' : '100%' }}>
                    {conversation.lastMessage || "No messages"}
                  </p>
                  {(conversation.unreadCount ?? 0) > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white shrink-0">
                      {(conversation.unreadCount ?? 0) > 99 ? "99+" : conversation.unreadCount}
                    </span>
                  )}
                </div>
                {/* Platform & Account Name - single line */}
                <div className="flex items-center gap-1 mt-1 overflow-hidden">
                  {/* Group indicator */}
                  {conversation.isGroup && (
                    <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 shrink-0">
                      <Users className="w-3 h-3" />
                      Group
                    </span>
                  )}
                  {/* LINE */}
                  {conversation.platform === "line" && conversation.lineAccountName && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-green-500/10 text-green-600 dark:text-green-400 truncate max-w-[80px] shrink-0">
                      <img src="/lineoa.png" alt="LINE" className="w-3 h-3" />
                      {conversation.lineAccountName}
                    </span>
                  )}
                  {/* Facebook */}
                  {conversation.platform === "facebook" && conversation.facebookPageName && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 truncate max-w-[80px] shrink-0">
                      <img src="/facebooklogo.webp" alt="Facebook" className="w-3 h-3" />
                      {conversation.facebookPageName}
                    </span>
                  )}
                  {/* Instagram */}
                  {conversation.platform === "instagram" && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 truncate max-w-[80px] shrink-0">
                      <Instagram className="w-3 h-3" />
                      {conversation.instagramAccountName || "Instagram"}
                    </span>
                  )}
                  {/* WhatsApp */}
                  {conversation.platform === "whatsapp" && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 truncate max-w-[80px] shrink-0">
                      💬 {conversation.whatsappAccountName || "WhatsApp"}
                    </span>
                  )}
                  {/* TikTok */}
                  {conversation.platform === "tiktokshop" && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-pink-500/10 text-pink-600 dark:text-pink-400 truncate max-w-[80px] shrink-0">
                      🎵 {conversation.tiktokShopAccountName || "TikTok"}
                    </span>
                  )}
                  {/* Telegram */}
                  {conversation.platform === "telegram" && (
                    <span className="flex items-center gap-1 text-[9px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 truncate max-w-[80px] shrink-0">
                      <img src="/telegram-icon-free-png.webp" alt="Telegram" className="w-3 h-3" />
                      {conversation.telegramAccountName || "Telegram"}
                    </span>
                  )}
                  {conversation.tags?.slice(0, 2).map((tag) => (
                    <span
                      key={tag.id}
                      className="text-[9px] px-1.5 py-0.5 rounded truncate max-w-[60px] shrink-0"
                      style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                  {(conversation.tags?.length || 0) > 2 && (
                    <span className="text-[9px] text-muted-foreground">+{(conversation.tags?.length || 0) - 2}</span>
                  )}
                </div>
              </div>
            </button>
          ))}

          {filteredConversations.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <MessageSquare className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No conversations</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
