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
  platform: "line" | "whatsapp" | "facebook" | "tiktokshop" | "telegram"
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
  // Version counter to force re-renders when conversations update
  conversationsVersion: number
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
  conversationsVersion: 0,

  setLoading: (loading) => set({ isLoading: loading }),

  setConversations: (conversations) => set((state) => ({ 
    conversations, 
    conversationsVersion: state.conversationsVersion + 1 
  })),

  addOrUpdateConversation: (conversation) =>
    set((state) => {
      console.log("[Store] addOrUpdateConversation called with:", conversation.id, conversation.customerName)
      console.log("[Store] Current conversations count:", state.conversations.length)
      
      const exists = state.conversations.find((c) => c.id === conversation.id)
      if (exists) {
        console.log("[Store] Updating existing conversation:", conversation.id, "lastMessage:", conversation.lastMessage, "unreadCount:", conversation.unreadCount)
        // If this conversation is currently selected, don't update unreadCount
        const isSelected = state.selectedConversation?.id === conversation.id
        const updatedConversations = state.conversations.map((c) => {
          if (c.id === conversation.id) {
            return {
              ...c,
              ...conversation,
              // Keep unreadCount at 0 if currently viewing, otherwise use the value from backend
              unreadCount: isSelected ? 0 : (conversation.unreadCount ?? c.unreadCount ?? 0),
              // Preserve tags if not provided in update
              tags: conversation.tags ?? c.tags,
            }
          }
          return c
        })
        return {
          conversations: [...updatedConversations],
          conversationsVersion: state.conversationsVersion + 1,
        }
      }
      // New conversation - add to top of list
      console.log("[Store] Adding NEW conversation:", conversation.id, conversation.customerName)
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
        platform: conversation.platform || "line",
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt,
        unreadCount: conversation.unreadCount || 1,
        status: conversation.status || "open",
        messages: [],
        tags: conversation.tags || [],
      }
      console.log("[Store] New conversations count:", state.conversations.length + 1)
      return {
        conversations: [newConv, ...state.conversations],
        conversationsVersion: state.conversationsVersion + 1,
      }
    }),

  setSelectedConversation: (conversation) => {
    set({ selectedConversation: conversation })
    if (conversation) {
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === conversation.id ? { ...c, unreadCount: 0 } : c
        ),
      }))
    }
  },

  addMessage: (conversationId, message) =>
    set((state) => {
      // Only increment unread if this conversation is not currently selected
      const isSelected = state.selectedConversation?.id === conversationId
      return {
        conversations: state.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: [...c.messages, message],
                lastMessage: message.content,
                lastMessageAt: message.timestamp,
                // Increment unread count only if not currently viewing this conversation
                unreadCount: isSelected ? 0 : (c.unreadCount || 0) + 1,
              }
            : c
        ),
        conversationsVersion: state.conversationsVersion + 1,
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
