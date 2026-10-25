import { create } from "zustand"

export interface Message {
  id: string
  conversationId: string
  content: string
  imageUrl?: string
  stickerUrl?: string
  sender: "customer" | "agent"
  senderName?: string
  senderAvatar?: string
  timestamp: Date
  status: "sent" | "delivered" | "read"
}

export interface ConversationTag {
  id: string
  name: string
  color: string
}

export interface Conversation {
  id: string
  customerId: string
  customerName: string
  customName?: string
  customerAvatar?: string
  lineAccountId?: string
  lineAccountName?: string
  whatsappAccountId?: string
  whatsappAccountName?: string
  facebookPageId?: string
  facebookPageName?: string
  tiktokShopAccountId?: string
  tiktokShopAccountName?: string
  telegramAccountId?: string
  telegramAccountName?: string
  instagramAccountId?: string
  instagramAccountName?: string
  platform: "line" | "whatsapp" | "facebook" | "instagram" | "tiktokshop" | "telegram"
  lastMessage?: string
  lastMessageAt?: Date
  unreadCount: number
  status: "open" | "closed" | "pending"
  isGroup?: boolean
  groupId?: string
  botEnabled?: boolean
  aiAutoReplyEnabled?: boolean
  messages: Message[]
  tags?: ConversationTag[]
}

interface InboxState {
  conversations: Conversation[]
  selectedConversation: Conversation | null
  isLoading: boolean
  setConversations: (conversations: Conversation[]) => void
  setSelectedConversation: (conversation: Conversation | null) => void
  addMessage: (conversationId: string, message: Message) => void
  addOrUpdateConversation: (conversation: Partial<Conversation> & { id: string }) => void
  updateConversation: (conversationId: string, updates: Partial<Conversation>) => void
  markAsRead: (conversationId: string) => void
  setLoading: (loading: boolean) => void
}

export const useInboxStore = create<InboxState>((set, get) => ({
  conversations: [],
  selectedConversation: null,
  isLoading: false,

  setLoading: (loading) => set({ isLoading: loading }),

  setConversations: (conversations) => set({ conversations }),

  addOrUpdateConversation: (conversation) =>
    set((state) => {
      const exists = state.conversations.find((c) => c.id === conversation.id)
      if (exists) {
        const isSelected = state.selectedConversation?.id === conversation.id
        const updatedConversations = state.conversations.map((c) => {
          if (c.id === conversation.id) {
            return {
              ...c,
              ...conversation,
              unreadCount: isSelected ? 0 : (conversation.unreadCount ?? c.unreadCount ?? 0),
              tags: conversation.tags ?? c.tags,
            }
          }
          return c
        })
        return { conversations: updatedConversations }
      }
      const newConv: Conversation = {
        id: conversation.id,
        customerId: conversation.customerId || "",
        customerName: conversation.customerName || "Unknown",
        customerAvatar: conversation.customerAvatar,
        lineAccountId: conversation.lineAccountId,
        lineAccountName: conversation.lineAccountName,
        whatsappAccountId: conversation.whatsappAccountId,
        whatsappAccountName: conversation.whatsappAccountName,
        telegramAccountId: conversation.telegramAccountId,
        telegramAccountName: conversation.telegramAccountName,
        instagramAccountId: conversation.instagramAccountId,
        instagramAccountName: conversation.instagramAccountName,
        platform: conversation.platform || "line",
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt,
        unreadCount: conversation.unreadCount || 1,
        status: conversation.status || "open",
        messages: [],
        tags: conversation.tags || [],
      }
      return { conversations: [newConv, ...state.conversations] }
    }),

  setSelectedConversation: (conversation) =>
    set((state) => ({
      selectedConversation: conversation,
      conversations: conversation
        ? state.conversations.map((c) =>
            c.id === conversation.id ? { ...c, unreadCount: 0 } : c
          )
        : state.conversations,
    })),

  addMessage: (conversationId, message) =>
    set((state) => {
      const isSelected = state.selectedConversation?.id === conversationId
      return {
        conversations: state.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: [...c.messages, message],
                lastMessage: message.content,
                lastMessageAt: message.timestamp,
                unreadCount: isSelected ? 0 : (c.unreadCount || 0) + 1,
              }
            : c
        ),
        selectedConversation:
          state.selectedConversation?.id === conversationId
            ? {
                ...state.selectedConversation,
                messages: [...state.selectedConversation.messages, message],
                lastMessage: message.content,
                lastMessageAt: message.timestamp,
              }
            : state.selectedConversation,
      }
    }),

  updateConversation: (conversationId, updates) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, ...updates } : c
      ),
    })),

  markAsRead: (conversationId) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      ),
    })),
}))
