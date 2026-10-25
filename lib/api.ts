const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002"

interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH"
  body?: unknown
  headers?: Record<string, string>
}

async function request<T>(
  endpoint: string,
  options: RequestOptions = {},
  skipAuth: boolean = false
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers = {} } = options

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null

  const config: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(!skipAuth && token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
  }

  if (body) {
    config.body = JSON.stringify(body)
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config)
    
    // Handle empty response (e.g., 204 No Content or DELETE requests)
    const contentType = response.headers.get("content-type")
    let data = null
    if (contentType && contentType.includes("application/json")) {
      const text = await response.text()
      if (text) {
        data = JSON.parse(text)
      }
    }

    if (!response.ok) {
      return { error: data?.message || (typeof data?.error === "string" ? data.error : null) || "An error occurred" }
    }

    return { data }
  } catch (error) {
    return { error: "Network error" }
  }
}

async function requestFormData<T>(
  endpoint: string,
  formData: FormData
): Promise<ApiResponse<T>> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null

  const config: RequestInit = {
    method: "POST",
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config)
    const data = await response.json()

    if (!response.ok) {
      return { error: data.message || "An error occurred" }
    }

    return { data }
  } catch (error) {
    return { error: "Network error" }
  }
}

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    request<{ token: string; user: { id: string; email: string; name: string } }>(
      "/api/auth/login",
      { method: "POST", body: { email, password } },
      true // skipAuth - don't send old token for login
    ),

  register: (email: string, password: string, name: string) =>
    request<{ token: string; user: { id: string; email: string; name: string } }>(
      "/api/auth/register",
      { method: "POST", body: { email, password, name } },
      true // skipAuth - don't send old token for register
    ),

  googleSignIn: (credential: string) =>
    request<{ token: string; user: { id: string; email: string; name: string }; isNewUser: boolean }>(
      "/api/auth/google",
      { method: "POST", body: { credential } },
      true // skipAuth - don't send old token for sign-in
    ),

  me: () =>
    request<{ id: string; email: string; name: string }>("/api/auth/me"),

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token")
    }
  },
}

// LINE Account API
export interface LineAccount {
  id: string
  name: string
  channelId: string
  status: "active" | "inactive"
  createdAt: string
}

export interface QuickReply {
  id: string
  lineAccountId: string
  title: string
  content: string
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export const lineAccountApi = {
  list: () => request<LineAccount[]>("/api/channels/line"),

  create: (data: {
    name: string
    channelId: string
    channelSecret: string
    accessToken: string
  }) =>
    request<LineAccount>("/api/channels/line", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: Partial<LineAccount>) =>
    request<LineAccount>(`/api/channels/line/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/line/${id}`, { method: "DELETE" }),

  getWebhookUrl: (id: string) =>
    request<{ webhookUrl: string }>(`/api/channels/line/${id}/webhook`),

  // Quick Reply API
  listQuickReplies: (lineAccountId: string) =>
    request<QuickReply[]>(`/api/channels/line/${lineAccountId}/quick-replies`),

  createQuickReply: (lineAccountId: string, data: { title: string; content: string; sortOrder?: number }) =>
    request<QuickReply>(`/api/channels/line/${lineAccountId}/quick-replies`, {
      method: "POST",
      body: data,
    }),

  updateQuickReply: (lineAccountId: string, replyId: string, data: { title: string; content: string; sortOrder?: number }) =>
    request<QuickReply>(`/api/channels/line/${lineAccountId}/quick-replies/${replyId}`, {
      method: "PUT",
      body: data,
    }),

  deleteQuickReply: (lineAccountId: string, replyId: string) =>
    request<void>(`/api/channels/line/${lineAccountId}/quick-replies/${replyId}`, { method: "DELETE" }),
}

// WhatsApp Business API
export interface WhatsAppAccount {
  id: string
  name: string
  phoneNumberId?: string
  businessAccountId?: string
  status: string
  createdAt: string
}

export const whatsappAccountApi = {
  list: () => request<WhatsAppAccount[]>("/api/channels/whatsapp"),

  create: (data: {
    name: string
    phoneNumberId: string
    businessAccountId: string
    accessToken: string
  }) =>
    request<WhatsAppAccount>("/api/channels/whatsapp", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: { name?: string; phoneNumberId?: string; businessAccountId?: string; accessToken?: string }) =>
    request<WhatsAppAccount>(`/api/channels/whatsapp/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/whatsapp/${id}`, { method: "DELETE" }),

  getWebhookUrl: (id: string) =>
    request<{ webhookUrl: string }>(`/api/channels/whatsapp/${id}/webhook`),
}

// WAHA (WhatsApp QR Scan) API
export interface WAHAAccount {
  id: string
  name: string
  sessionName: string
  phoneNumber?: string
  status: string
  createdAt: string
}

export const wahaApi = {
  list: () => request<WAHAAccount[]>("/api/channels/waha"),

  create: (data: { name: string }) =>
    request<WAHAAccount>("/api/channels/waha", {
      method: "POST",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/waha/${id}`, { method: "DELETE" }),

  getQRCode: (id: string) =>
    request<{ qrCode: string }>(`/api/channels/waha/${id}/qr`),

  getStatus: (id: string) =>
    request<{ status: string }>(`/api/channels/waha/${id}/status`),
}

// WhatsApp Embedded Signup API
export const whatsappEmbeddedApi = {
  getConfig: () =>
    request<{ appId: string; configId: string; redirectUri: string }>("/api/channels/whatsapp/embedded-signup/config"),

  processData: (data: { phone_number_id: string; waba_id: string; access_token: string; display_phone?: string }) =>
    request<WhatsAppAccount>("/api/channels/whatsapp/embedded-signup/process", {
      method: "POST",
      body: data,
    }),
}

// Conversation API
export interface ConversationTag {
  id: string
  name: string
  color: string
}

export interface Conversation {
  id: string
  customerId: string
  customerName: string
  customerAvatar?: string
  lineAccountId?: string
  lineAccountName?: string
  whatsappAccountId?: string
  whatsappAccountName?: string
  platform: "line" | "whatsapp"
  lastMessage?: string
  lastMessageAt?: string
  unreadCount: number
  status: "open" | "closed" | "pending"
  tags?: ConversationTag[]
}

export interface Message {
  id: string
  conversationId: string
  content: string
  imageUrl?: string
  stickerUrl?: string
  sender: "customer" | "agent"
  senderName?: string
  senderAvatar?: string
  timestamp: string
  status: "sent" | "delivered" | "read"
}

export interface CustomerInfo {
  conversationId: string
  phone: string
  email: string
  address: string
  notes: string
  customField1: string
  customField2: string
  customField3: string
  updatedAt: string
}

export const inboxApi = {
  listConversations: (params?: {
    status?: string
    lineAccountId?: string
    page?: number
    limit?: number
  }) => {
    const query = new URLSearchParams()
    if (params?.status) query.set("status", params.status)
    if (params?.lineAccountId) query.set("lineAccountId", params.lineAccountId)
    if (params?.page) query.set("page", params.page.toString())
    if (params?.limit) query.set("limit", params.limit.toString())
    return request<{ conversations: Conversation[]; total: number }>(
      `/api/inbox?${query.toString()}`
    )
  },

  getConversation: (id: string) =>
    request<Conversation>(`/api/inbox/${id}`),

  getMessages: (conversationId: string, params?: { page?: number; limit?: number }) => {
    const query = new URLSearchParams()
    if (params?.page) query.set("page", params.page.toString())
    if (params?.limit) query.set("limit", params.limit.toString())
    return request<{ messages: Message[]; total: number }>(
      `/api/inbox/${conversationId}/messages?${query.toString()}`
    )
  },

  sendMessage: (conversationId: string, content: string, platform?: string, imageUrl?: string) =>
    request<Message>(`/api/inbox/${conversationId}/messages`, {
      method: "POST",
      body: { content, platform, imageUrl },
    }),

  uploadImage: (file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    return requestFormData<{ url: string; contentType: string; size: number }>("/api/upload", formData)
  },

  markAsRead: (conversationId: string) =>
    request<void>(`/api/inbox/${conversationId}/read`, { method: "POST" }),

  updateStatus: (conversationId: string, status: "open" | "closed" | "pending") =>
    request<Conversation>(`/api/inbox/${conversationId}/status`, {
      method: "PUT",
      body: { status },
    }),

  sendTypingIndicator: (conversationId: string) =>
    request<void>(`/api/inbox/${conversationId}/typing`, { method: "POST" }),

  summarizeOrder: (conversationId: string) =>
    request<{ summary: string }>(`/api/inbox/${conversationId}/summarize`, { method: "POST" }),

  updateCustomName: (conversationId: string, customName: string) =>
    request<{ id: string; customName: string }>(`/api/inbox/${conversationId}/customer-name`, {
      method: "PUT",
      body: { customName },
    }),

  toggleBot: (conversationId: string, enabled: boolean) =>
    request<{ id: string; botEnabled: boolean }>(`/api/inbox/${conversationId}/bot`, {
      method: "PUT",
      body: { enabled },
    }),

  toggleAI: (conversationId: string, enabled: boolean) =>
    request<{ id: string; aiAutoReplyEnabled: boolean }>(`/api/inbox/${conversationId}/ai-bot`, {
      method: "PUT",
      body: { enabled },
    }),

  getConversationTags: (conversationId: string) =>
    request<Tag[]>(`/api/inbox/${conversationId}/tags`),

  addTagToConversation: (conversationId: string, tagId: string) =>
    request<void>(`/api/inbox/${conversationId}/tags/${tagId}`, { method: "POST" }),

  removeTagFromConversation: (conversationId: string, tagId: string) =>
    request<void>(`/api/inbox/${conversationId}/tags/${tagId}`, { method: "DELETE" }),

  getCustomerInfo: (conversationId: string) =>
    request<CustomerInfo>(`/api/inbox/${conversationId}/customer-info`),

  saveCustomerInfo: (conversationId: string, info: Partial<CustomerInfo>) =>
    request<{ success: boolean }>(`/api/inbox/${conversationId}/customer-info`, {
      method: "PUT",
      body: info,
    }),
}

// Tag API
export interface Tag {
  id: string
  tenantId: string
  name: string
  color: string
  createdAt: string
  updatedAt: string
}

export const tagApi = {
  list: () => request<Tag[]>("/api/tags"),

  create: (data: { name: string; color?: string }) =>
    request<Tag>("/api/tags", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: { name: string; color?: string }) =>
    request<Tag>(`/api/tags/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/tags/${id}`, { method: "DELETE" }),
}

// Broadcast API
export type BroadcastChannelType = "line" | "facebook" | "whatsapp" | "telegram"

export interface BroadcastResult {
  totalUsers: number
  successCount: number
  failedCount: number
  outsideWindowCount?: number
  sentAt: string
}

export interface BroadcastHistory {
  id: string
  tenantId: string
  lineAccountId?: string
  lineAccountName?: string
  channelType: BroadcastChannelType
  channelId: string
  channelName?: string
  tagId: string
  tagName: string
  tagColor: string
  message: string
  messageType: string
  flexJson?: string
  imageUrl?: string
  totalUsers: number
  successCount: number
  failedCount: number
  createdAt: string
}

export interface LineAccountQuota {
  id: string
  name: string
  quotaType: string
  totalQuota: number
  usedQuota: number
  remaining: number
}

export interface BroadcastAudienceMember {
  conversationId: string
  customerName: string
  lastCustomerMessageAt?: string
  eligible: boolean
  hoursSinceLastMessage?: number
}

export const broadcastApi = {
  send: (data: {
    tagId: string;
    lineAccountId?: string;
    channelType?: BroadcastChannelType;
    channelId?: string;
    message: string;
    imageUrl?: string;
    messageType?: "text" | "flex" | "template";
    flexJson?: string;
    templateTitle?: string;
    templateSubtitle?: string;
    templateButtonText?: string;
    templateButtonUrl?: string;
  }) =>
    request<BroadcastResult>("/api/broadcast", {
      method: "POST",
      body: data,
    }),

  getHistory: (params?: { lineAccountId?: string; channelType?: BroadcastChannelType; channelId?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams()
    if (params?.lineAccountId) query.set("lineAccountId", params.lineAccountId)
    if (params?.channelType) query.set("channelType", params.channelType)
    if (params?.channelId) query.set("channelId", params.channelId)
    if (params?.limit) query.set("limit", params.limit.toString())
    if (params?.offset) query.set("offset", params.offset.toString())
    return request<{ history: BroadcastHistory[]; total: number; limit: number; offset: number }>(
      `/api/broadcast/history?${query.toString()}`
    )
  },

  getQuotas: () => request<LineAccountQuota[]>("/api/broadcast/quotas"),

  getAudience: (params: { tagId: string; channelType: BroadcastChannelType; channelId?: string }) => {
    const query = new URLSearchParams()
    query.set("tagId", params.tagId)
    query.set("channelType", params.channelType)
    if (params.channelId) query.set("channelId", params.channelId)
    return request<{ members: BroadcastAudienceMember[] }>(`/api/broadcast/audience?${query.toString()}`)
  },
}

// Admin API
export interface Admin {
  id: string
  tenantId: string
  email: string
  name: string
  role: string
  status: string
  // Sidebar URLs this admin may see. null = never configured (legacy default menu).
  allowedMenus?: string[] | null
  // For role "doctor": the doctor (in /doctors) this login belongs to
  doctorId?: string | null
  createdAt: string
  updatedAt: string
}

export interface ChannelAssignment {
  id?: string
  adminId?: string
  channelType: "line" | "wasender" | "tiktokshop" | "facebook" | "telegram" | "whatsapp" | "instagram"
  channelId: string
}

export const adminApi = {
  list: () => request<Admin[]>("/api/admins"),

  create: (data: { email: string; password: string; name: string; role?: string; workShiftId?: string; allowedMenus?: string[]; doctorId?: string }) =>
    request<Admin>("/api/admins", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<Admin>(`/api/admins/${id}`),

  update: (id: string, data: { email: string; name: string; role: string; status: string; workShiftId?: string; allowedMenus?: string[]; doctorId?: string }) =>
    request<Admin>(`/api/admins/${id}`, {
      method: "PUT",
      body: data,
    }),

  updatePassword: (id: string, password: string) =>
    request<void>(`/api/admins/${id}/password`, {
      method: "PUT",
      body: { password },
    }),

  delete: (id: string) =>
    request<void>(`/api/admins/${id}`, { method: "DELETE" }),

  getChannelAssignments: (id: string) =>
    request<ChannelAssignment[]>(`/api/admins/${id}/channels`),

  setChannelAssignments: (id: string, assignments: ChannelAssignment[]) =>
    request<void>(`/api/admins/${id}/channels`, {
      method: "PUT",
      body: assignments,
    }),

  login: (email: string, password: string) =>
    request<{ 
      token?: string; 
      user?: { id: string; email: string; name: string; role: string };
      requireOTP?: boolean;
      adminId?: string;
      adminName?: string;
      message?: string;
    }>(
      "/api/auth/admin/login",
      {
        method: "POST",
        body: { email, password },
      }
    ),

  verifyOTP: (adminId: string, otpCode: string) =>
    request<{ token: string; user: { id: string; email: string; name: string; role: string } }>(
      "/api/auth/admin/verify-otp",
      {
        method: "POST",
        body: { adminId, otpCode },
      }
    ),
}

// TikTok Shop Account API
export interface TikTokShopAccount {
  id: string
  name: string
  shopId?: string
  shopName?: string
  status: "pending" | "active" | "inactive"
  createdAt: string
}

export const tiktokShopApi = {
  list: () => request<TikTokShopAccount[]>("/api/channels/tiktokshop"),

  create: (data: { name: string; appKey: string; appSecret: string }) =>
    request<TikTokShopAccount>("/api/channels/tiktokshop", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<TikTokShopAccount>(`/api/channels/tiktokshop/${id}`),

  update: (id: string, data: { name?: string; appKey?: string; appSecret?: string }) =>
    request<TikTokShopAccount>(`/api/channels/tiktokshop/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/tiktokshop/${id}`, { method: "DELETE" }),

  getWebhookUrl: (id: string) =>
    request<{ webhookUrl: string }>(`/api/channels/tiktokshop/${id}/webhook`),

  getAuthUrl: (id: string) =>
    request<{ authUrl: string; state: string }>(`/api/channels/tiktokshop/${id}/auth-url`),

  // One-click connect with the platform's own TikTok Shop app (sellers never handle App Key/Secret)
  getConfig: () => request<{ platformConfigured: boolean }>("/api/channels/tiktokshop/config"),

  connect: (name?: string) =>
    request<{ accountId: string; authUrl: string }>("/api/channels/tiktokshop/connect", {
      method: "POST",
      body: { name: name || "" },
    }),
}

// Facebook Page API
export interface FacebookPage {
  id: string
  name: string
  pageId: string
  pageName?: string
  status: "active" | "inactive"
  createdAt: string
}

export interface FacebookPageOption {
  id: string
  name: string
  access_token: string
  category: string
}

// Facebook Persistent Menu
export interface PersistentMenuItem {
  type: "postback" | "web_url" | "nested"
  title: string
  payload?: string
  url?: string
  webviewHeightRatio?: "compact" | "tall" | "full"
  callToActions?: PersistentMenuItem[]
}

export interface PersistentMenu {
  enabled: boolean
  items: PersistentMenuItem[]
}

// Instagram Account API
export interface InstagramAccount {
  id: string
  tenantId: string
  name: string
  instagramAccountId: string
  username: string
  status: string
  createdAt: string
  updatedAt: string
}

export const instagramAccountApi = {
  list: () => request<InstagramAccount[]>("/api/channels/instagram"),

  create: (data: { name: string; instagramAccountId: string; username: string; accessToken: string }) =>
    request<InstagramAccount>("/api/channels/instagram", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<InstagramAccount>(`/api/channels/instagram/${id}`),

  update: (id: string, data: { name?: string; status?: string }) =>
    request<InstagramAccount>(`/api/channels/instagram/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/instagram/${id}`, { method: "DELETE" }),

  getWebhookUrl: (id: string) =>
    request<{ webhookUrl: string }>(`/api/channels/instagram/${id}/webhook`),

  getOAuthUrl: () =>
    request<{ authUrl: string; state: string }>("/api/channels/instagram/oauth/url"),

  oauthCallback: (code: string) =>
    request<{ accounts: InstagramAccount[]; message: string }>("/api/channels/instagram/oauth/callback", {
      method: "POST",
      body: { code },
    }),
}

// Telegram Account API (MTProto - User Account)
export interface TelegramAccount {
  id: string
  tenantId: string
  name: string
  phone: string
  userId: number
  username: string
  firstName: string
  lastName: string
  status: string
  createdAt: string
  updatedAt: string
}

export const telegramAccountApi = {
  list: () => request<TelegramAccount[]>("/api/channels/telegram"),

  sendCode: (data: { phone: string; name?: string }) =>
    request<{ message: string; phone: string }>("/api/channels/telegram/send-code", {
      method: "POST",
      body: data,
    }),

  verifyCode: (data: { phone: string; code: string }) =>
    request<TelegramAccount>("/api/channels/telegram/verify-code", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<TelegramAccount>(`/api/channels/telegram/${id}`),

  update: (id: string, data: { name?: string; status?: string }) =>
    request<TelegramAccount>(`/api/channels/telegram/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/telegram/${id}`, { method: "DELETE" }),
}

export const facebookPageApi = {
  list: () => request<FacebookPage[]>("/api/channels/facebook"),

  create: (data: { name: string; pageId: string; pageName: string; pageAccessToken: string }) =>
    request<FacebookPage>("/api/channels/facebook", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<FacebookPage>(`/api/channels/facebook/${id}`),

  update: (id: string, data: { name?: string; pageName?: string; status?: string }) =>
    request<FacebookPage>(`/api/channels/facebook/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/channels/facebook/${id}`, { method: "DELETE" }),

  getWebhookUrl: (id: string) =>
    request<{ webhookUrl: string }>(`/api/channels/facebook/${id}/webhook`),

  getOAuthUrl: () =>
    request<{ authUrl: string; state: string }>("/api/channels/facebook/oauth/url"),

  listAvailablePages: (token: string) =>
    request<FacebookPageOption[]>(`/api/channels/facebook/pages?token=${token}`),

  connectPage: (data: { pageId: string; pageName: string; pageAccessToken: string }) =>
    request<FacebookPage>("/api/channels/facebook/connect", {
      method: "POST",
      body: data,
    }),

  getPersistentMenu: (id: string) =>
    request<PersistentMenu>(`/api/channels/facebook/${id}/persistent-menu`),

  setPersistentMenu: (id: string, data: PersistentMenu) =>
    request<PersistentMenu>(`/api/channels/facebook/${id}/persistent-menu`, {
      method: "PUT",
      body: data,
    }),

  deletePersistentMenu: (id: string) =>
    request<void>(`/api/channels/facebook/${id}/persistent-menu`, {
      method: "DELETE",
    }),
}

// User Management API (Owner Dashboard)
export interface User {
  id: string
  email: string
  name: string
  tenantId: string
  role: string
  allowed_channels: string[]
  package_id: string
  package_expires_at: string | null
  createdAt: string
  updatedAt: string
}

export const userApi = {
  list: () => request<User[]>("/api/users"),

  create: (data: { email: string; password: string; name: string; role?: string; allowed_channels?: string[]; package_id?: string }) =>
    request<User>("/api/users", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: { name?: string; role?: string; allowed_channels?: string[]; package_id?: string }) =>
    request<User>(`/api/users/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/users/${id}`, { method: "DELETE" }),
}

// Package API
export interface Package {
  id: string
  tenantId: string
  name: string
  description: string
  durationDays: number
  maxLineAccounts: number
  maxWhatsappAccounts: number
  maxFacebookPages: number
  maxTelegramAccounts: number
  maxInstagramAccounts: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const packageApi = {
  list: () => request<Package[]>("/api/packages"),

  create: (data: {
    name: string
    description?: string
    durationDays: number
    maxLineAccounts: number
    maxWhatsappAccounts: number
    maxFacebookPages: number
    maxTelegramAccounts: number
    maxInstagramAccounts: number
    isActive: boolean
  }) =>
    request<Package>("/api/packages", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<Package>(`/api/packages/${id}`),

  update: (id: string, data: {
    name?: string
    description?: string
    durationDays?: number
    maxLineAccounts?: number
    maxWhatsappAccounts?: number
    maxFacebookPages?: number
    maxTelegramAccounts?: number
    maxInstagramAccounts?: number
    isActive?: boolean
  }) =>
    request<Package>(`/api/packages/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/packages/${id}`, { method: "DELETE" }),
}

// Knowledge API
export interface KnowledgeItem {
  id: string
  tenantId: string
  channelId: string
  channelType: string
  title: string
  keywords: string[]
  answerText: string
  answerImageUrl?: string
  isActive: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export const knowledgeApi = {
  list: () => request<KnowledgeItem[]>("/api/knowledge"),

  create: (data: {
    title: string
    keywords: string[]
    answerText: string
    answerImageUrl?: string
    isActive?: boolean
    sortOrder?: number
    channelId?: string
    channelType?: string
  }) =>
    request<KnowledgeItem>("/api/knowledge", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: {
    title?: string
    keywords?: string[]
    answerText?: string
    answerImageUrl?: string
    isActive?: boolean
    sortOrder?: number
    channelId?: string
    channelType?: string
  }) =>
    request<KnowledgeItem>(`/api/knowledge/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/knowledge/${id}`, { method: "DELETE" }),
}

// AI Settings API
export interface AISettingsItem {
  id: string
  tenantId: string
  channelType: string
  channelId: string
  enabled: boolean
  systemPrompt: string
  model: string
  createdAt: string
  updatedAt: string
}

export const aiSettingsApi = {
  list: () => request<AISettingsItem[]>("/api/ai-settings"),

  getByChannel: (channelType: string, channelId: string) =>
    request<AISettingsItem>(`/api/ai-settings/${channelType}/${channelId}`),

  upsert: (channelType: string, channelId: string, data: {
    enabled: boolean
    systemPrompt: string
    model: string
  }) =>
    request<AISettingsItem>(`/api/ai-settings/${channelType}/${channelId}`, {
      method: "PUT",
      body: data,
    }),

  test: (data: { channelType: string; channelId: string; message: string }) =>
    request<{ reply: string; message?: string }>("/api/ai-settings/test", {
      method: "POST",
      body: data,
    }),
}

// Bot/AI Defaults API — default toggle state applied to brand-new conversations
export interface BotDefaultItem {
  id: string
  tenantId: string
  channelType: string
  channelId: string
  botEnabled: boolean
  aiEnabled: boolean
  createdAt: string
  updatedAt: string
}

export const botDefaultsApi = {
  list: () => request<BotDefaultItem[]>("/api/bot-defaults"),

  upsert: (channelType: string, channelId: string, data: { botEnabled: boolean; aiEnabled: boolean }) =>
    request<BotDefaultItem>(`/api/bot-defaults/${channelType}/${channelId}`, {
      method: "PUT",
      body: data,
    }),

  applyToExisting: (channelType: string, channelId: string) =>
    request<{ updatedCount: number; botEnabled: boolean; aiEnabled: boolean }>(
      `/api/bot-defaults/${channelType}/${channelId}/apply`,
      { method: "POST" }
    ),
}

// Follow-up Flow API
export type FollowUpChannelType = "line" | "whatsapp" | "telegram"

export interface FollowUpFlow {
  id: string
  tenantId: string
  channelType: FollowUpChannelType
  lineAccountId?: string
  lineAccountName?: string
  whatsappAccountId?: string
  whatsappAccountName?: string
  wahaAccountId?: string
  wahaAccountName?: string
  telegramAccountId?: string
  telegramAccountName?: string
  name: string
  messageText: string
  imageUrl?: string
  maxPushes: number
  intervalMinutes: number
  allowedStartHour: number
  allowedEndHour: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PaymentStatus {
  paymentStatus: "none" | "pending" | "paid"
  pushCount: number
  isActive: boolean
  lastPushedAt?: string
  flowId?: string
}

export const followUpFlowApi = {
  list: () => request<FollowUpFlow[]>("/api/follow-up-flows"),

  create: (data: {
    channelType?: FollowUpChannelType
    lineAccountId?: string
    whatsappAccountId?: string
    wahaAccountId?: string
    telegramAccountId?: string
    name: string
    messageText: string
    imageUrl?: string
    maxPushes: number
    intervalMinutes: number
    allowedStartHour: number
    allowedEndHour: number
  }) =>
    request<FollowUpFlow>("/api/follow-up-flows", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: Partial<FollowUpFlow>) =>
    request<FollowUpFlow>(`/api/follow-up-flows/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/follow-up-flows/${id}`, { method: "DELETE" }),
}

export const paymentStatusApi = {
  get: (conversationId: string) =>
    request<PaymentStatus>(`/api/inbox/${conversationId}/payment-status`),

  set: (conversationId: string, status: "paid" | "pending", lineAccountId?: string) =>
    request<{ status: string }>(`/api/inbox/${conversationId}/payment-status`, {
      method: "PUT",
      body: { status, lineAccountId },
    }),
}

// Greeting Message API
export type GreetingChannelType = "line" | "facebook" | "instagram" | "whatsapp" | "telegram"

export interface GreetingMessage {
  id: string
  tenantId: string
  channelType: GreetingChannelType
  lineAccountId: string
  lineAccountName?: string
  facebookPageId?: string
  facebookPageName?: string
  whatsappAccountId?: string
  whatsappAccountName?: string
  wahaAccountId?: string
  wahaAccountName?: string
  telegramAccountId?: string
  telegramAccountName?: string
  instagramAccountId?: string
  instagramAccountName?: string
  messageText: string
  imageUrl?: string
  quickReplies: string[]
  isActive: boolean
  cooldownMinutes: number
  createdAt: string
  updatedAt: string
}

export const greetingMessageApi = {
  list: () => request<GreetingMessage[]>("/api/greeting-messages"),

  create: (data: {
    channelType?: GreetingChannelType
    lineAccountId?: string
    facebookPageId?: string
    whatsappAccountId?: string
    wahaAccountId?: string
    telegramAccountId?: string
    instagramAccountId?: string
    messageText: string
    imageUrl?: string
    quickReplies?: string[]
    cooldownMinutes?: number
  }) =>
    request<GreetingMessage>("/api/greeting-messages", {
      method: "POST",
      body: data,
    }),

  update: (id: string, data: Partial<GreetingMessage>) =>
    request<GreetingMessage>(`/api/greeting-messages/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/greeting-messages/${id}`, { method: "DELETE" }),

  clone: (
    id: string,
    data?: {
      channelType?: string
      lineAccountId?: string
      facebookPageId?: string
      whatsappAccountId?: string
      wahaAccountId?: string
      telegramAccountId?: string
      instagramAccountId?: string
    }
  ) =>
    request<GreetingMessage>(`/api/greeting-messages/${id}/clone`, {
      method: "POST",
      body: data || {},
    }),
}

// Flow Node types
export interface ImagemapArea {
  x: number
  y: number
  width: number
  height: number
}

export interface ImagemapAction {
  type: string
  text: string
  label?: string
  area: ImagemapArea
}

export interface ImagemapData {
  altText: string
  messageText?: string
  baseUrl: string
  baseSize: { width: number; height: number }
  actions: ImagemapAction[]
}

export interface FlowNode {
  id: string
  greetingId: string
  parentNodeId: string | null
  triggerText: string
  goToNodeId?: string | null
  captureResponse?: boolean
  useAiReply?: boolean
  nodeType: "text" | "imagemap" | "book_appointment"
  bookingType?: string
  messageText: string
  imageUrl?: string
  quickReplies: string[]
  imagemapData: ImagemapData
  sortOrder: number
  createdAt: string
  updatedAt: string
}

// AI-generated flow draft (preview before saving)
export interface DraftFlowNode {
  tempId: string
  parentTempId: string | null
  triggerText: string
  goToTempId?: string | null
  captureResponse?: boolean
  useAiReply?: boolean
  nodeType: "text" | "imagemap" | "book_appointment"
  bookingType?: string
  messageText: string
  quickReplies?: string[]
  imagemapData?: ImagemapData | null
}

export interface FlowDraft {
  rootMessage: string
  rootQuickReplies: string[]
  nodes: DraftFlowNode[]
}

export const greetingFlowApi = {
  listNodes: (greetingId: string) =>
    request<FlowNode[]>(`/api/greeting-messages/${greetingId}/nodes`),

  generateFlow: (greetingId: string, prompt: string) =>
    request<FlowDraft>(`/api/greeting-messages/${greetingId}/flow/generate`, {
      method: "POST",
      body: { prompt },
    }),

  applyFlow: (greetingId: string, draft: FlowDraft) =>
    request<FlowNode[]>(`/api/greeting-messages/${greetingId}/flow/apply`, {
      method: "POST",
      body: draft,
    }),

  createNode: (greetingId: string, data: Partial<FlowNode>) =>
    request<FlowNode>(`/api/greeting-messages/${greetingId}/nodes`, {
      method: "POST",
      body: data,
    }),

  updateNode: (greetingId: string, nodeId: string, data: Partial<FlowNode>) =>
    request<FlowNode>(`/api/greeting-messages/${greetingId}/nodes/${nodeId}`, {
      method: "PUT",
      body: data,
    }),

  deleteNode: (greetingId: string, nodeId: string) =>
    request<void>(`/api/greeting-messages/${greetingId}/nodes/${nodeId}`, {
      method: "DELETE",
    }),
}

// AI Knowledge Files API
export interface AIKnowledgeFile {
  id: string
  tenantId: string
  fileName: string
  fileUrl: string
  fileType: string
  fileSize: number
  content: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

async function uploadFormData<T>(endpoint: string, formData: FormData): Promise<ApiResponse<T>> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: formData,
    })
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      return { error: errorData.error || `HTTP ${response.status}` }
    }
    const data = await response.json()
    return { data }
  } catch (err) {
    return { error: (err as Error).message }
  }
}

export const aiKnowledgeApi = {
  list: () => request<AIKnowledgeFile[]>("/api/ai-knowledge"),

  upload: (file: File, content: string) => {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("content", content)
    return uploadFormData<AIKnowledgeFile>("/api/ai-knowledge/upload", formData)
  },

  updateContent: (id: string, content: string) =>
    request<AIKnowledgeFile>(`/api/ai-knowledge/${id}/content`, {
      method: "PUT",
      body: { content },
    }),

  toggleActive: (id: string, isActive: boolean) =>
    request<{ id: string; isActive: boolean }>(`/api/ai-knowledge/${id}/toggle`, {
      method: "PUT",
      body: { isActive },
    }),

  delete: (id: string) =>
    request<void>(`/api/ai-knowledge/${id}`, { method: "DELETE" }),
}

// Product API
export interface Product {
  id: string
  tenantId: string
  name: string
  description: string
  price: number
  unit: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const productApi = {
  list: () => request<Product[]>("/api/products"),

  create: (data: { name: string; description?: string; price: number; unit?: string; isActive: boolean }) =>
    request<Product>("/api/products", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<Product>(`/api/products/${id}`),

  update: (id: string, data: { name?: string; description?: string; price?: number; unit?: string; isActive?: boolean }) =>
    request<Product>(`/api/products/${id}`, {
      method: "PUT",
      body: data,
    }),

  delete: (id: string) =>
    request<void>(`/api/products/${id}`, { method: "DELETE" }),
}

// Company Info API
export interface CompanyInfo2 {
  id: string
  tenantId: string
  companyName: string
  address: string
  taxId: string
  phone: string
  email: string
  logoUrl: string
  createdAt: string
  updatedAt: string
}

export const companyInfoApi = {
  get: () => request<CompanyInfo2>("/api/company-info"),

  save: (data: { companyName: string; address: string; taxId: string; phone: string; email: string; logoUrl?: string }) =>
    request<CompanyInfo2>("/api/company-info", {
      method: "PUT",
      body: data,
    }),
}

// Document API
export interface DocumentItem {
  productId: string
  name: string
  description: string
  quantity: number
  unitPrice: number
  total: number
}

export interface Document {
  id: string
  tenantId: string
  documentType: "quotation" | "invoice" | "receipt"
  documentNumber: string
  customerName: string
  customerAddress: string
  customerPhone: string
  customerEmail: string
  items: DocumentItem[]
  subtotal: number
  vatRate: number
  vatAmount: number
  total: number
  notes: string
  status: string
  createdAt: string
  updatedAt: string
}

export const documentApi = {
  list: () => request<Document[]>("/api/documents"),

  create: (data: {
    documentType: "quotation" | "invoice" | "receipt"
    customerName: string
    customerAddress?: string
    customerPhone?: string
    customerEmail?: string
    items: DocumentItem[]
    subtotal: number
    vatRate: number
    vatAmount: number
    total: number
    notes?: string
  }) =>
    request<Document>("/api/documents", {
      method: "POST",
      body: data,
    }),

  get: (id: string) => request<Document>(`/api/documents/${id}`),

  updateStatus: (id: string, status: string) =>
    request<{ success: boolean }>(`/api/documents/${id}/status`, {
      method: "PUT",
      body: { status },
    }),

  delete: (id: string) =>
    request<void>(`/api/documents/${id}`, { method: "DELETE" }),
}

// ---- Booking & Google Calendar ----

export interface Booking {
  id: string
  tenantId: string
  conversationId?: string
  googleEventId?: string
  title: string
  description: string
  customerName: string
  customerPhone: string
  startTime: string
  endTime: string
  channelType: string
  channelName: string
  status: string
  createdAt: string
  updatedAt: string
}

export interface CalendarEvent {
  id: string
  title: string
  description: string
  startTime: string
  endTime: string
  isBooking: boolean
  status: string
}

export interface FreeSlot {
  startTime: string
  endTime: string
}

export const googleApi = {
  getAuthURL: () => request<{ url: string }>("/api/google/auth-url"),
  getStatus: () => request<{ connected: boolean; googleEmail?: string; connectedAt?: string }>("/api/google/status"),
  disconnect: () => request<{ success: boolean }>("/api/google/disconnect", { method: "DELETE" }),
}

export const bookingApi = {
  list: (start?: string, end?: string) => {
    const params = new URLSearchParams()
    if (start) params.set("start", start)
    if (end) params.set("end", end)
    return request<{ bookings: Booking[] }>(`/api/bookings?${params.toString()}`)
  },

  create: (data: {
    title: string
    description?: string
    customerName?: string
    customerPhone?: string
    startTime: string
    endTime: string
    channelType?: string
    channelName?: string
    conversationId?: string
  }) => request<Booking>("/api/bookings", { method: "POST", body: data }),

  get: (id: string) => request<Booking>(`/api/bookings/${id}`),

  cancel: (id: string) =>
    request<{ success: boolean }>(`/api/bookings/${id}/cancel`, { method: "PUT" }),

  getCalendarEvents: (start: string, end: string) =>
    request<{ events: CalendarEvent[] }>(`/api/bookings/calendar-events?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`),

  getFreeSlots: (date: string) =>
    request<{ slots: FreeSlot[] }>(`/api/bookings/free-slots?date=${date}`),
}

// =============================================
// Clinic Module Types & APIs
// =============================================

export interface Patient {
  id: string
  tenantId: string
  firstName: string
  lastName: string
  idCard: string
  dateOfBirth: string | null
  gender: string
  bloodType: string
  address: string
  phone: string
  email: string
  allergies: string
  chronicDiseases: string
  notes: string
  createdAt: string
  updatedAt: string
}

export interface Doctor {
  id: string
  tenantId: string
  name: string
  licenseNumber: string
  specialty: string
  phone: string
  email: string
  avatarUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ClinicService {
  id: string
  tenantId: string
  clinicId: string
  name: string
  description: string
  category: string
  price: number
  durationMinutes: number
  doctorFee: number
  doctorFeeType: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Appointment {
  id: string
  tenantId: string
  clinicId: string
  patientId: string
  doctorId: string
  serviceId: string
  conversationId: string
  bookingId: string
  appointmentDate: string
  startTime: string
  endTime: string
  room: string
  status: string
  notes: string
  isWalkin: boolean
  queueNumber: number
  patientName?: string
  doctorName?: string
  serviceName?: string
  createdAt: string
  updatedAt: string
}

export interface TreatmentRecord {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  appointmentId: string
  chiefComplaint: string
  presentIllness: string
  vitalBp: string
  vitalHr: number
  vitalTemp: number
  vitalRr: number
  vitalWeight: number
  vitalHeight: number
  diagnosis: string
  icd10Code: string
  treatmentPlan: string
  proceduresDone: string
  notes: string
  patientName?: string
  doctorName?: string
  createdAt: string
  updatedAt: string
}

export interface TreatmentImage {
  id: string
  treatmentRecordId: string
  imageUrl: string
  imageType: string
  caption: string
  createdAt: string
}

export interface Medication {
  id: string
  tenantId: string
  name: string
  genericName: string
  unit: string
  price: number
  stock: number
  minStock: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface PrescriptionItem {
  id: string
  prescriptionId: string
  medicationId: string
  medicationName?: string
  dosage: string
  frequency: string
  duration: string
  quantity: number
  notes: string
  createdAt: string
}

export interface Prescription {
  id: string
  tenantId: string
  treatmentRecordId: string
  patientId: string
  doctorId: string
  status: string
  notes: string
  items?: PrescriptionItem[]
  patientName?: string
  doctorName?: string
  createdAt: string
  updatedAt: string
}

export const patientApi = {
  list: (search?: string) => {
    const params = search ? `?search=${encodeURIComponent(search)}` : ""
    return request<Patient[]>(`/api/patients${params}`)
  },
  get: (id: string) => request<Patient>(`/api/patients/${id}`),
  create: (data: Partial<Patient>) => request<Patient>("/api/patients", { method: "POST", body: data }),
  update: (id: string, data: Partial<Patient>) => request<Patient>(`/api/patients/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/patients/${id}`, { method: "DELETE" }),
  linkConversation: (patientId: string, conversationId: string) =>
    request<{ success: boolean }>(`/api/patients/${patientId}/conversations/${conversationId}`, { method: "POST" }),
  unlinkConversation: (patientId: string, conversationId: string) =>
    request<{ success: boolean }>(`/api/patients/${patientId}/conversations/${conversationId}`, { method: "DELETE" }),
  getByConversation: (conversationId: string) => request<Patient | null>(`/api/inbox/${conversationId}/patient`),
}

export const doctorApi = {
  list: () => request<Doctor[]>("/api/doctors"),
  get: (id: string) => request<Doctor>(`/api/doctors/${id}`),
  create: (data: Partial<Doctor>) => request<Doctor>("/api/doctors", { method: "POST", body: data }),
  update: (id: string, data: Partial<Doctor>) => request<Doctor>(`/api/doctors/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/doctors/${id}`, { method: "DELETE" }),
}

export const clinicServiceApi = {
  list: () => request<ClinicService[]>("/api/clinic-services"),
  get: (id: string) => request<ClinicService>(`/api/clinic-services/${id}`),
  create: (data: Partial<ClinicService>) => request<ClinicService>("/api/clinic-services", { method: "POST", body: data }),
  update: (id: string, data: Partial<ClinicService>) => request<ClinicService>(`/api/clinic-services/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/clinic-services/${id}`, { method: "DELETE" }),
}

// Slot capacity / deposit config and booking rules (bot-driven clinic bookings)
export interface BookingItem {
  type: "service" | "bundle"
  id: string
  name: string
  price: number
  durationMinutes: number
  slotCapacity: number
  depositAmount: number
}

export interface BookingSettings {
  openTime: string
  closeTime: string
  closedWeekdays: number[]
  slotStepMinutes: number
  advanceDays: number
  holdMinutes: number
  slip2goSecret?: string
  slip2goConfigured: boolean
  slip2goBaseUrl: string
  receiverAccountType: string
  receiverAccountNumber: string
  receiverAccountName: string
  paymentInstructions: string
  promptpayQrUrl: string
}

export interface SlotReservation {
  id: string
  itemType: string
  itemName: string
  channel: string
  customerName: string
  customerPhone: string
  slotDate: string
  startTime: string
  endTime: string
  status: "held" | "confirmed" | "cancelled" | "expired" | "paid_conflict"
  depositAmount: number
  depositPaid: boolean
  slipTransRef?: string
}

export const clinicBookingApi = {
  getSettings: () => request<BookingSettings>("/api/clinic-booking/settings"),
  saveSettings: (data: Partial<BookingSettings>) => request<BookingSettings>("/api/clinic-booking/settings", { method: "PUT", body: data }),
  listItems: () => request<BookingItem[]>("/api/clinic-booking/items"),
  saveItemConfig: (type: "service" | "bundle", id: string, data: { slotCapacity: number; depositAmount: number; durationMinutes: number }) =>
    request<void>(`/api/clinic-booking/items/${type}/${id}`, { method: "PUT", body: data }),
  listReservations: (from?: string, to?: string) =>
    request<SlotReservation[]>(`/api/clinic-booking/reservations${from && to ? `?from=${from}&to=${to}` : ""}`),
}

export interface Clinic {
  id: string
  tenantId: string
  name: string
  address: string
  phone: string
  logoUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const clinicApi = {
  list: () => request<Clinic[]>("/api/clinics"),
  get: (id: string) => request<Clinic>(`/api/clinics/${id}`),
  create: (data: Partial<Clinic>) => request<Clinic>("/api/clinics", { method: "POST", body: data }),
  update: (id: string, data: Partial<Clinic>) => request<Clinic>(`/api/clinics/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/clinics/${id}`, { method: "DELETE" }),
  listDoctors: (id: string) => request<string[]>(`/api/clinics/${id}/doctors`),
  addDoctor: (id: string, doctorId: string) => request<void>(`/api/clinics/${id}/doctors/${doctorId}`, { method: "POST" }),
  removeDoctor: (id: string, doctorId: string) => request<void>(`/api/clinics/${id}/doctors/${doctorId}`, { method: "DELETE" }),
  listPatients: (id: string) => request<string[]>(`/api/clinics/${id}/patients`),
  addPatient: (id: string, patientId: string) => request<void>(`/api/clinics/${id}/patients/${patientId}`, { method: "POST" }),
  removePatient: (id: string, patientId: string) => request<void>(`/api/clinics/${id}/patients/${patientId}`, { method: "DELETE" }),
}

export interface ExaminationRoom {
  id: string
  tenantId: string
  clinicId: string
  name: string
  description: string
  floor: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const examinationRoomApi = {
  list: () => request<ExaminationRoom[]>("/api/examination-rooms"),
  get: (id: string) => request<ExaminationRoom>(`/api/examination-rooms/${id}`),
  create: (data: Partial<ExaminationRoom>) => request<ExaminationRoom>("/api/examination-rooms", { method: "POST", body: data }),
  update: (id: string, data: Partial<ExaminationRoom>) => request<ExaminationRoom>(`/api/examination-rooms/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/examination-rooms/${id}`, { method: "DELETE" }),
}

export interface MonthlyStats {
  month: string
  totalPatients: number
  newPatients: number
  totalAppointments: number
  completedAppointments: number
  cancelledAppointments: number
  totalRevenue: number
}

export interface PopularService {
  serviceId: string
  serviceName: string
  count: number
  revenue: number
}

export interface DashboardStats {
  monthly: MonthlyStats[]
  popularServices: PopularService[]
  todayRevenue: number
  monthRevenue: number
  // Month income by source (from the ERP ledger)
  monthCourseRevenue: number
  monthTreatmentRevenue: number
  monthOtherRevenue: number
  // Doctor fees earned but not yet paid out / paid out this month
  pendingDoctorFee: number
  monthDoctorFeePaid: number
  totalPatients: number
  activeDoctors: number
}

export interface ClinicBranchStats {
  clinicId: string
  clinicName: string
  todayTotal: number
  todayCompleted: number
  todayWaiting: number
  monthTotal: number
  monthCompleted: number
  totalPatients: number
  activeDoctors: number
}

export interface DashboardStatsByClinic {
  overall: DashboardStats
  branches: ClinicBranchStats[]
}

export const appointmentApi = {
  list: (date?: string, patientId?: string, clinicId?: string) => {
    const params = new URLSearchParams()
    if (date) params.set("date", date)
    if (patientId) params.set("patientId", patientId)
    if (clinicId) params.set("clinicId", clinicId)
    return request<Appointment[]>(`/api/appointments?${params.toString()}`)
  },
  listByDateRange: (startDate: string, endDate: string) => {
    return request<Appointment[]>(`/api/appointments?startDate=${startDate}&endDate=${endDate}`)
  },
  get: (id: string) => request<Appointment>(`/api/appointments/${id}`),
  create: (data: Partial<Appointment> & { date?: string }) => request<Appointment>("/api/appointments", { method: "POST", body: data }),
  update: (id: string, data: Partial<Appointment>) => request<Appointment>(`/api/appointments/${id}`, { method: "PUT", body: data }),
  updateStatus: (id: string, status: string) => request<{ success: boolean }>(`/api/appointments/${id}/status`, { method: "PUT", body: { status } }),
  delete: (id: string) => request<void>(`/api/appointments/${id}`, { method: "DELETE" }),
  getTodayStats: (clinicId?: string) => {
    const params = new URLSearchParams()
    if (clinicId) params.set("clinicId", clinicId)
    return request<{ total: number; completed: number; waiting: number }>(`/api/appointments/today-stats?${params.toString()}`)
  },
  getDashboardStats: () => request<DashboardStats>("/api/appointments/dashboard-stats"),
  getDashboardStatsByClinic: () => request<DashboardStatsByClinic>("/api/appointments/dashboard-stats-by-clinic"),
}

export interface BillingInvoice {
  id: string
  tenantId: string
  treatmentId: string
  patientName: string
  doctorName: string
  documentNumber: string
  items: { name: string; quantity: number; unitPrice: number; total: number }[]
  subtotal: number
  vatRate: number
  vatAmount: number
  total: number
  notes: string
  status: string
  createdAt: string
}

export const treatmentApi = {
  list: (patientId: string) => request<TreatmentRecord[]>(`/api/treatments?patientId=${patientId}`),
  get: (id: string) => request<TreatmentRecord>(`/api/treatments/${id}`),
  create: (data: Partial<TreatmentRecord>) => request<TreatmentRecord>("/api/treatments", { method: "POST", body: data }),
  update: (id: string, data: Partial<TreatmentRecord>) => request<TreatmentRecord>(`/api/treatments/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/treatments/${id}`, { method: "DELETE" }),
  listImages: (treatmentId: string) => request<TreatmentImage[]>(`/api/treatments/${treatmentId}/images`),
  addImage: (treatmentId: string, data: { imageUrl: string; imageType: string; caption: string }) =>
    request<TreatmentImage>(`/api/treatments/${treatmentId}/images`, { method: "POST", body: data }),
  deleteImage: (treatmentId: string, imageId: string) =>
    request<void>(`/api/treatments/${treatmentId}/images/${imageId}`, { method: "DELETE" }),
  generateInvoice: (treatmentId: string, vatRate?: number) =>
    request<BillingInvoice>(`/api/treatments/${treatmentId}/invoice`, { method: "POST", body: { vatRate: vatRate ?? 7 } }),
}

export const medicationApi = {
  list: () => request<Medication[]>("/api/medications"),
  get: (id: string) => request<Medication>(`/api/medications/${id}`),
  create: (data: Partial<Medication>) => request<Medication>("/api/medications", { method: "POST", body: data }),
  update: (id: string, data: Partial<Medication>) => request<Medication>(`/api/medications/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/medications/${id}`, { method: "DELETE" }),
  listLowStock: () => request<Medication[]>("/api/medications/low-stock"),
  adjustStock: (id: string, delta: number) => request<{ success: boolean }>(`/api/medications/${id}/adjust-stock`, { method: "POST", body: { delta } }),
}

export const prescriptionApi = {
  list: (patientId: string) => request<Prescription[]>(`/api/prescriptions?patientId=${patientId}`),
  get: (id: string) => request<Prescription>(`/api/prescriptions/${id}`),
  create: (data: {
    treatmentRecordId: string
    patientId: string
    doctorId?: string
    notes?: string
    items: { medicationId: string; dosage: string; frequency: string; duration: string; quantity: number; notes?: string }[]
  }) => request<Prescription>("/api/prescriptions", { method: "POST", body: data }),
  dispense: (id: string) => request<{ success: boolean }>(`/api/prescriptions/${id}/dispense`, { method: "POST" }),
}

// =============================================
// Spa & Massage Module
// =============================================

export interface SpaBranch {
  id: string
  tenantId: string
  name: string
  address: string
  phone: string
  logoUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export const spaBranchApi = {
  list: () => request<{ data: SpaBranch[] }>("/api/spa-branches"),
  get: (id: string) => request<SpaBranch>(`/api/spa-branches/${id}`),
  create: (data: Partial<SpaBranch>) => request<SpaBranch>("/api/spa-branches", { method: "POST", body: data }),
  update: (id: string, data: Partial<SpaBranch>) => request<SpaBranch>(`/api/spa-branches/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/spa-branches/${id}`, { method: "DELETE" }),
}

export interface Therapist {
  id: string
  tenantId: string
  branchId: string
  name: string
  nickname: string
  phone: string
  email: string
  avatarUrl: string
  specialties: string[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface TherapistSchedule {
  id: string
  therapistId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  isAvailable: boolean
  createdAt: string
}

export interface SpaService {
  id: string
  tenantId: string
  branchId: string
  name: string
  description: string
  category: string
  price: number
  durationMinutes: number
  imageUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SpaRoom {
  id: string
  tenantId: string
  branchId: string
  name: string
  roomType: string
  capacity: number
  status: string
  notes: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SpaBooking {
  id: string
  tenantId: string
  branchId: string
  customerName: string
  customerPhone: string
  conversationId: string
  serviceId: string
  therapistId: string
  roomId: string
  bookingDate: string
  startTime: string
  endTime: string
  status: string
  notes: string
  isWalkin: boolean
  queueNumber: number
  serviceName?: string
  therapistName?: string
  roomName?: string
  createdAt: string
  updatedAt: string
}

export interface SpaBilling {
  id: string
  tenantId: string
  bookingId: string
  customerName: string
  receiptNumber: string
  subtotal: number
  discountAmount: number
  discountNote: string
  vatRate: number
  vatAmount: number
  total: number
  paymentMethod: string
  status: string
  notes: string
  items?: SpaBillingItem[]
  createdAt: string
  updatedAt: string
}

export interface SpaBillingItem {
  id: string
  billingId: string
  name: string
  quantity: number
  unitPrice: number
  total: number
  createdAt: string
}

export interface SpaMembership {
  id: string
  tenantId: string
  name: string
  tier: string
  discountPercent: number
  description: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface SpaMemberPackage {
  id: string
  tenantId: string
  customerName: string
  customerPhone: string
  conversationId: string
  membershipId: string
  packageName: string
  packageType: string
  totalCredits: number
  usedCredits: number
  remainingCredits: number
  totalSessions: number
  usedSessions: number
  remainingSessions: number
  price: number
  expiresAt: string | null
  status: string
  membershipName?: string
  createdAt: string
  updatedAt: string
}

export interface SpaPackageUsage {
  id: string
  packageId: string
  bookingId: string
  amount: number
  sessionsUsed: number
  note: string
  createdAt: string
}

export interface SpaReview {
  id: string
  tenantId: string
  bookingId: string
  therapistId: string
  conversationId: string
  customerName: string
  rating: number
  comment: string
  therapistName?: string
  createdAt: string
}

export const therapistApi = {
  list: (branchId?: string) => {
    const params = new URLSearchParams()
    if (branchId) params.set("branchId", branchId)
    const q = params.toString()
    return request<Therapist[]>(`/api/therapists${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<Therapist>(`/api/therapists/${id}`),
  create: (data: Partial<Therapist>) => request<Therapist>("/api/therapists", { method: "POST", body: data }),
  update: (id: string, data: Partial<Therapist>) => request<Therapist>(`/api/therapists/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/therapists/${id}`, { method: "DELETE" }),
  getSchedules: (id: string) => request<TherapistSchedule[]>(`/api/therapists/${id}/schedules`),
  setSchedule: (id: string, data: Partial<TherapistSchedule>) => request<{ success: boolean }>(`/api/therapists/${id}/schedules`, { method: "POST", body: data }),
}

export const spaServiceApi = {
  list: (branchId?: string) => {
    const params = new URLSearchParams()
    if (branchId) params.set("branchId", branchId)
    const q = params.toString()
    return request<SpaService[]>(`/api/spa-services${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<SpaService>(`/api/spa-services/${id}`),
  create: (data: Partial<SpaService>) => request<SpaService>("/api/spa-services", { method: "POST", body: data }),
  update: (id: string, data: Partial<SpaService>) => request<SpaService>(`/api/spa-services/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/spa-services/${id}`, { method: "DELETE" }),
}

export const spaRoomApi = {
  list: (branchId?: string) => {
    const params = new URLSearchParams()
    if (branchId) params.set("branchId", branchId)
    const q = params.toString()
    return request<SpaRoom[]>(`/api/spa-rooms${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<SpaRoom>(`/api/spa-rooms/${id}`),
  create: (data: Partial<SpaRoom>) => request<SpaRoom>("/api/spa-rooms", { method: "POST", body: data }),
  update: (id: string, data: Partial<SpaRoom>) => request<SpaRoom>(`/api/spa-rooms/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/spa-rooms/${id}`, { method: "DELETE" }),
}

export interface SpaDashboardStats {
  todayBookings: number
  todayCompleted: number
  todayWaiting: number
  todayRevenue: number
  monthRevenue: number
  monthBookings: number
  activeTherapists: number
  activeRooms: number
  activePackages: number
  avgRating: number
  totalReviews: number
}

export interface SpaPopularService {
  serviceName: string
  count: number
  revenue: number
}

export interface SpaTopTherapist {
  therapistName: string
  count: number
  avgRating: number
}

export const spaBookingApi = {
  list: (date?: string, conversationId?: string, branchId?: string) => {
    const params = new URLSearchParams()
    if (date) params.set("date", date)
    if (conversationId) params.set("conversationId", conversationId)
    if (branchId) params.set("branchId", branchId)
    const q = params.toString()
    return request<SpaBooking[]>(`/api/spa-bookings${q ? "?" + q : ""}`)
  },
  listByDateRange: (startDate: string, endDate: string) => {
    return request<SpaBooking[]>(`/api/spa-bookings?startDate=${startDate}&endDate=${endDate}`)
  },
  get: (id: string) => request<SpaBooking>(`/api/spa-bookings/${id}`),
  create: (data: Partial<SpaBooking>) => request<SpaBooking>("/api/spa-bookings", { method: "POST", body: data }),
  update: (id: string, data: Partial<SpaBooking>) => request<SpaBooking>(`/api/spa-bookings/${id}`, { method: "PUT", body: data }),
  updateStatus: (id: string, status: string) => request<{ success: boolean }>(`/api/spa-bookings/${id}/status`, { method: "PUT", body: { status } }),
  delete: (id: string) => request<void>(`/api/spa-bookings/${id}`, { method: "DELETE" }),
  todayStats: () => request<{ total: number; completed: number; waiting: number }>("/api/spa-bookings/today-stats"),
  dashboard: () => request<{ stats: SpaDashboardStats; popularServices: SpaPopularService[]; topTherapists: SpaTopTherapist[] }>("/api/spa-bookings/dashboard"),
}

export const spaBillingApi = {
  list: () => request<SpaBilling[]>("/api/spa-billing"),
  get: (id: string) => request<SpaBilling>(`/api/spa-billing/${id}`),
  create: (data: { bookingId?: string; customerName: string; subtotal: number; discountAmount?: number; discountNote?: string; vatRate?: number; paymentMethod?: string; notes?: string; items?: { name: string; quantity: number; unitPrice: number }[] }) =>
    request<SpaBilling>("/api/spa-billing", { method: "POST", body: data }),
  pay: (id: string, paymentMethod: string) => request<{ success: boolean }>(`/api/spa-billing/${id}/pay`, { method: "POST", body: { paymentMethod } }),
}

export const spaMembershipApi = {
  list: () => request<SpaMembership[]>("/api/spa-memberships"),
  get: (id: string) => request<SpaMembership>(`/api/spa-memberships/${id}`),
  create: (data: Partial<SpaMembership>) => request<SpaMembership>("/api/spa-memberships", { method: "POST", body: data }),
  update: (id: string, data: Partial<SpaMembership>) => request<SpaMembership>(`/api/spa-memberships/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/spa-memberships/${id}`, { method: "DELETE" }),
}

export const spaPackageApi = {
  list: (conversationId?: string) => {
    const params = new URLSearchParams()
    if (conversationId) params.set("conversationId", conversationId)
    const q = params.toString()
    return request<SpaMemberPackage[]>(`/api/spa-packages${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<SpaMemberPackage>(`/api/spa-packages/${id}`),
  create: (data: Partial<SpaMemberPackage>) => request<SpaMemberPackage>("/api/spa-packages", { method: "POST", body: data }),
  use: (id: string, data: { credits?: number; sessionsUsed?: number; bookingId?: string; note?: string }) =>
    request<{ success: boolean }>(`/api/spa-packages/${id}/use`, { method: "POST", body: data }),
  usage: (id: string) => request<SpaPackageUsage[]>(`/api/spa-packages/${id}/usage`),
}

export const spaReviewApi = {
  list: () => request<SpaReview[]>("/api/spa-reviews"),
  create: (data: Partial<SpaReview>) => request<SpaReview>("/api/spa-reviews", { method: "POST", body: data }),
  stats: () => request<{ averageRating: number; totalReviews: number }>("/api/spa-reviews/stats"),
}

// =============================================
// ERP Module (Phase 1: Finance & Payments)
// =============================================

export interface FinanceCategory {
  id: string
  tenantId: string
  name: string
  type: "income" | "expense"
  color: string
  icon: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface BankAccount {
  id: string
  tenantId: string
  name: string
  bankName: string
  accountNumber: string
  accountType: string
  balance: number
  isDefault: boolean
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface FinanceTransaction {
  id: string
  tenantId: string
  type: "income" | "expense"
  categoryId: string
  categoryName?: string
  categoryColor?: string
  bankAccountId: string
  bankName?: string
  referenceType: string
  referenceId: string
  description: string
  amount: number
  transactionDate: string
  paymentMethod: string
  receiptNumber: string
  notes: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface FinanceSummary {
  totalIncome: number
  totalExpense: number
  netProfit: number
  byCategory: { categoryId: string; categoryName: string; color: string; type: string; total: number }[]
  byMonth: { month: string; income: number; expense: number; net: number }[]
}

export interface FinanceDashboardStats {
  todayIncome: number
  todayExpense: number
  monthIncome: number
  monthExpense: number
  monthNet: number
  yearIncome: number
  yearExpense: number
  yearNet: number
  recentTransactions: FinanceTransaction[]
  monthlyTrend: { month: string; income: number; expense: number; net: number }[]
  incomeBySource: { label: string; total: number }[]
  incomeByMethod: { label: string; total: number }[]
  expenseByCategory: { label: string; total: number }[]
  pendingDoctorFee: number
}

export interface PaymentRecord {
  id: string
  tenantId: string
  referenceType: string
  referenceId: string
  customerName: string
  amount: number
  paymentMethod: string
  bankAccountId: string
  bankName?: string
  receiptNumber: string
  notes: string
  status: string
  paymentDate: string
  createdBy: string
  createdAt: string
  source?: string
  channel?: string
  slipUrl?: string
}

export interface DailySettlement {
  id: string
  tenantId: string
  settlementDate: string
  cashTotal: number
  transferTotal: number
  creditCardTotal: number
  qrTotal: number
  otherTotal: number
  grandTotal: number
  notes: string
  status: string
  closedBy: string
  closedAt: string | null
  createdAt: string
  updatedAt: string
}

export const financeCategoryApi = {
  list: (type?: string) => {
    const params = new URLSearchParams()
    if (type) params.set("type", type)
    const q = params.toString()
    return request<FinanceCategory[]>(`/api/finance-categories${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<FinanceCategory>(`/api/finance-categories/${id}`),
  create: (data: { name: string; type: string; color?: string; icon?: string }) =>
    request<FinanceCategory>("/api/finance-categories", { method: "POST", body: data }),
  update: (id: string, data: Partial<FinanceCategory>) =>
    request<FinanceCategory>(`/api/finance-categories/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/finance-categories/${id}`, { method: "DELETE" }),
}

export const bankAccountApi = {
  list: () => request<BankAccount[]>("/api/bank-accounts"),
  get: (id: string) => request<BankAccount>(`/api/bank-accounts/${id}`),
  create: (data: { name: string; bankName?: string; accountNumber?: string; accountType?: string; balance?: number; isDefault?: boolean }) =>
    request<BankAccount>("/api/bank-accounts", { method: "POST", body: data }),
  update: (id: string, data: Partial<BankAccount>) =>
    request<BankAccount>(`/api/bank-accounts/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/bank-accounts/${id}`, { method: "DELETE" }),
}

export const financeApi = {
  list: (params?: { type?: string; startDate?: string; endDate?: string; categoryId?: string }) => {
    const query = new URLSearchParams()
    if (params?.type) query.set("type", params.type)
    if (params?.startDate) query.set("startDate", params.startDate)
    if (params?.endDate) query.set("endDate", params.endDate)
    if (params?.categoryId) query.set("categoryId", params.categoryId)
    const q = query.toString()
    return request<FinanceTransaction[]>(`/api/finance${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<FinanceTransaction>(`/api/finance/${id}`),
  create: (data: {
    type: string; categoryId?: string; bankAccountId?: string; referenceType?: string;
    referenceId?: string; description: string; amount: number; transactionDate?: string;
    paymentMethod?: string; notes?: string
  }) => request<FinanceTransaction>("/api/finance", { method: "POST", body: data }),
  update: (id: string, data: Partial<FinanceTransaction>) =>
    request<FinanceTransaction>(`/api/finance/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/finance/${id}`, { method: "DELETE" }),
  summary: (startDate?: string, endDate?: string) => {
    const query = new URLSearchParams()
    if (startDate) query.set("startDate", startDate)
    if (endDate) query.set("endDate", endDate)
    const q = query.toString()
    return request<FinanceSummary>(`/api/finance/summary${q ? "?" + q : ""}`)
  },
  dashboard: () => request<FinanceDashboardStats>("/api/finance/dashboard"),
}

export const paymentApi = {
  list: (params?: { startDate?: string; endDate?: string; method?: string }) => {
    const query = new URLSearchParams()
    if (params?.startDate) query.set("startDate", params.startDate)
    if (params?.endDate) query.set("endDate", params.endDate)
    if (params?.method) query.set("method", params.method)
    const q = query.toString()
    return request<PaymentRecord[]>(`/api/payments${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<PaymentRecord>(`/api/payments/${id}`),
  create: (data: {
    customerName?: string; amount: number; paymentMethod?: string; bankAccountId?: string;
    source?: string; channel?: string; slipUrl?: string; notes?: string
  }) => request<PaymentRecord>("/api/payments", { method: "POST", body: data }),
  settlement: (date?: string) => {
    const query = new URLSearchParams()
    if (date) query.set("date", date)
    const q = query.toString()
    return request<DailySettlement>(`/api/payments/settlement${q ? "?" + q : ""}`)
  },
  closeSettlement: (date: string, notes?: string) =>
    request<DailySettlement>("/api/payments/settlement/close", { method: "POST", body: { date, notes } }),
}

// =============================================
// ERP Module (Phase 2: Inventory & Stock)
// =============================================

export interface InventoryCategory {
  id: string
  tenantId: string
  name: string
  description: string
  parentId: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface InventoryItem {
  id: string
  tenantId: string
  categoryId: string
  categoryName?: string
  sku: string
  name: string
  description: string
  unit: string
  costPrice: number
  sellingPrice: number
  currentStock: number
  minStock: number
  maxStock: number
  location: string
  barcode: string
  imageUrl: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface LowStockItem {
  id: string
  name: string
  sku: string
  unit: string
  currentStock: number
  minStock: number
  categoryName: string
}

export interface TopMovingItem {
  id: string
  name: string
  sku: string
  unit: string
  quantity: number
}

export interface InventoryDashboard {
  totalItems: number
  totalValue: number
  lowStockCount: number
  outOfStockCount: number
  totalStockIn: number
  totalStockOut: number
  lowStockItems: LowStockItem[]
  topMovingItems: TopMovingItem[]
}

export interface StockMovement {
  id: string
  tenantId: string
  itemId: string
  itemName?: string
  itemSku?: string
  itemUnit?: string
  type: "in" | "out" | "adjustment"
  quantity: number
  unitCost: number
  totalCost: number
  referenceType: string
  referenceId: string
  lotNumber: string
  expiryDate: string
  supplier: string
  reason: string
  notes: string
  stockBefore: number
  stockAfter: number
  createdBy: string
  createdAt: string
}

export interface StockCountItem {
  id: string
  stockCountId: string
  itemId: string
  itemName?: string
  itemSku?: string
  itemUnit?: string
  systemStock: number
  actualStock: number
  difference: number
  notes: string
}

export interface StockCount {
  id: string
  tenantId: string
  countNumber: string
  countDate: string
  status: string
  notes: string
  createdBy: string
  completedBy: string
  completedAt: string | null
  createdAt: string
  updatedAt: string
  items?: StockCountItem[]
}

export const inventoryCategoryApi = {
  list: () => request<InventoryCategory[]>("/api/inventory-categories"),
  get: (id: string) => request<InventoryCategory>(`/api/inventory-categories/${id}`),
  create: (data: { name: string; description?: string; parentId?: string }) =>
    request<InventoryCategory>("/api/inventory-categories", { method: "POST", body: data }),
  update: (id: string, data: Partial<InventoryCategory>) =>
    request<InventoryCategory>(`/api/inventory-categories/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/inventory-categories/${id}`, { method: "DELETE" }),
}

export const inventoryApi = {
  list: (params?: { categoryId?: string; search?: string; lowStock?: boolean }) => {
    const query = new URLSearchParams()
    if (params?.categoryId) query.set("categoryId", params.categoryId)
    if (params?.search) query.set("search", params.search)
    if (params?.lowStock) query.set("lowStock", "true")
    const q = query.toString()
    return request<InventoryItem[]>(`/api/inventory${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<InventoryItem>(`/api/inventory/${id}`),
  create: (data: {
    categoryId?: string; sku?: string; name: string; description?: string; unit?: string;
    costPrice?: number; sellingPrice?: number; currentStock?: number; minStock?: number;
    maxStock?: number; location?: string; barcode?: string; imageUrl?: string
  }) => request<InventoryItem>("/api/inventory", { method: "POST", body: data }),
  update: (id: string, data: Partial<InventoryItem>) =>
    request<InventoryItem>(`/api/inventory/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/inventory/${id}`, { method: "DELETE" }),
  dashboard: () => request<InventoryDashboard>("/api/inventory/dashboard"),
}

export const stockMovementApi = {
  list: (params?: { itemId?: string; type?: string; startDate?: string; endDate?: string }) => {
    const query = new URLSearchParams()
    if (params?.itemId) query.set("itemId", params.itemId)
    if (params?.type) query.set("type", params.type)
    if (params?.startDate) query.set("startDate", params.startDate)
    if (params?.endDate) query.set("endDate", params.endDate)
    const q = query.toString()
    return request<StockMovement[]>(`/api/stock-movements${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<StockMovement>(`/api/stock-movements/${id}`),
  create: (data: {
    itemId: string; type: string; quantity: number; unitCost?: number;
    lotNumber?: string; expiryDate?: string; supplier?: string; reason?: string; notes?: string
  }) => request<StockMovement>("/api/stock-movements", { method: "POST", body: data }),
}

export const stockCountApi = {
  list: (status?: string) => {
    const query = new URLSearchParams()
    if (status) query.set("status", status)
    const q = query.toString()
    return request<StockCount[]>(`/api/stock-counts${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<StockCount>(`/api/stock-counts/${id}`),
  create: (data: { countDate: string; notes?: string; items: { itemId: string; systemStock: number; actualStock: number; notes?: string }[] }) =>
    request<StockCount>("/api/stock-counts", { method: "POST", body: data }),
  complete: (id: string) =>
    request<{ success: boolean }>(`/api/stock-counts/${id}/complete`, { method: "POST" }),
}

// =============================================
// ERP Module (Phase 4: CRM)
// =============================================

export interface CrmSegment {
  id: string
  tenantId: string
  name: string
  description: string
  color: string
  isActive: boolean
  count?: number
  createdAt: string
  updatedAt: string
}

export interface CrmCustomer {
  id: string
  tenantId: string
  code: string
  firstName: string
  lastName: string
  email: string
  phone: string
  lineId: string
  gender: string
  dateOfBirth: string
  address: string
  avatarUrl: string
  segmentId: string
  segmentName?: string
  tags: string[]
  source: string
  patientId: string
  spaCustomerId: string
  conversationId: string
  loyaltyPoints: number
  loyaltyTier: string
  totalSpent: number
  totalVisits: number
  lastVisitAt: string | null
  firstVisitAt: string | null
  lifetimeValue: number
  avgOrderValue: number
  notes: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CrmActivity {
  id: string
  tenantId: string
  customerId: string
  customerName?: string
  type: string
  title: string
  description: string
  referenceType: string
  referenceId: string
  amount: number
  createdBy: string
  createdAt: string
}

export interface CrmTierCount {
  tier: string
  count: number
}

export interface CrmDashboard {
  totalCustomers: number
  newThisMonth: number
  activeThisMonth: number
  totalRevenue: number
  avgLifetimeValue: number
  topCustomers: CrmCustomer[]
  segmentBreakdown: CrmSegment[]
  recentActivities: CrmActivity[]
  tierBreakdown: CrmTierCount[]
}

export interface LoyaltyTier {
  id: string
  tenantId: string
  name: string
  minPoints: number
  discountPercent: number
  pointsMultiplier: number
  color: string
  benefits: string
  sortOrder: number
  memberCount?: number
  createdAt: string
  updatedAt: string
}

export interface LoyaltyTransaction {
  id: string
  tenantId: string
  customerId: string
  customerName?: string
  type: "earn" | "redeem" | "adjust" | "expire"
  points: number
  balanceAfter: number
  referenceType: string
  referenceId: string
  description: string
  createdBy: string
  createdAt: string
}

export const crmSegmentApi = {
  list: () => request<CrmSegment[]>("/api/crm-segments"),
  get: (id: string) => request<CrmSegment>(`/api/crm-segments/${id}`),
  create: (data: { name: string; description?: string; color?: string }) =>
    request<CrmSegment>("/api/crm-segments", { method: "POST", body: data }),
  update: (id: string, data: Partial<CrmSegment>) =>
    request<CrmSegment>(`/api/crm-segments/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/crm-segments/${id}`, { method: "DELETE" }),
}

export const crmCustomerApi = {
  list: (params?: { segmentId?: string; tier?: string; search?: string }) => {
    const query = new URLSearchParams()
    if (params?.segmentId) query.set("segmentId", params.segmentId)
    if (params?.tier) query.set("tier", params.tier)
    if (params?.search) query.set("search", params.search)
    const q = query.toString()
    return request<CrmCustomer[]>(`/api/crm-customers${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<CrmCustomer>(`/api/crm-customers/${id}`),
  create: (data: {
    firstName: string; lastName?: string; email?: string; phone?: string; lineId?: string;
    gender?: string; dateOfBirth?: string; address?: string; segmentId?: string; tags?: string[]; notes?: string
  }) => request<CrmCustomer>("/api/crm-customers", { method: "POST", body: data }),
  update: (id: string, data: Partial<CrmCustomer>) =>
    request<CrmCustomer>(`/api/crm-customers/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/crm-customers/${id}`, { method: "DELETE" }),
  dashboard: () => request<CrmDashboard>("/api/crm-customers/dashboard"),
  addTag: (id: string, tag: string) =>
    request<{ success: boolean }>(`/api/crm-customers/${id}/tag`, { method: "POST", body: { tag } }),
  removeTag: (id: string, tag: string) =>
    request<{ success: boolean }>(`/api/crm-customers/${id}/tag`, { method: "DELETE", body: { tag } }),
}

export const crmActivityApi = {
  list: (params?: { customerId?: string; type?: string }) => {
    const query = new URLSearchParams()
    if (params?.customerId) query.set("customerId", params.customerId)
    if (params?.type) query.set("type", params.type)
    const q = query.toString()
    return request<CrmActivity[]>(`/api/crm-activities${q ? "?" + q : ""}`)
  },
  create: (data: { customerId: string; type: string; title: string; description?: string; amount?: number }) =>
    request<CrmActivity>("/api/crm-activities", { method: "POST", body: data }),
}

export const loyaltyTierApi = {
  list: () => request<LoyaltyTier[]>("/api/crm-tiers"),
  get: (id: string) => request<LoyaltyTier>(`/api/crm-tiers/${id}`),
  create: (data: { name: string; minPoints: number; discountPercent?: number; pointsMultiplier?: number; color?: string; benefits?: string; sortOrder?: number }) =>
    request<LoyaltyTier>("/api/crm-tiers", { method: "POST", body: data }),
  update: (id: string, data: Partial<LoyaltyTier>) =>
    request<LoyaltyTier>(`/api/crm-tiers/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/crm-tiers/${id}`, { method: "DELETE" }),
}

export const loyaltyApi = {
  list: (params?: { customerId?: string; type?: string }) => {
    const query = new URLSearchParams()
    if (params?.customerId) query.set("customerId", params.customerId)
    if (params?.type) query.set("type", params.type)
    const q = query.toString()
    return request<LoyaltyTransaction[]>(`/api/crm-loyalty${q ? "?" + q : ""}`)
  },
  earn: (data: { customerId: string; points: number; referenceType?: string; referenceId?: string; description?: string }) =>
    request<LoyaltyTransaction>("/api/crm-loyalty/earn", { method: "POST", body: data }),
  redeem: (data: { customerId: string; points: number; description?: string }) =>
    request<LoyaltyTransaction>("/api/crm-loyalty/redeem", { method: "POST", body: data }),
  adjust: (data: { customerId: string; points: number; description?: string }) =>
    request<LoyaltyTransaction>("/api/crm-loyalty/adjust", { method: "POST", body: data }),
}

// =============================================
// Course Bundle & Doctor Fee
// =============================================

export interface CourseBundleItem {
  id: string
  bundleId: string
  serviceId: string
  serviceName?: string
  sessions: number
  doctorFeePerSession: number
  doctorFeeType: string
  sortOrder: number
}

export interface CourseBundle {
  id: string
  tenantId: string
  name: string
  description: string
  originalPrice: number
  sellingPrice: number
  totalSessions: number
  validityDays: number
  isActive: boolean
  items?: CourseBundleItem[]
  createdAt: string
  updatedAt: string
}

export interface CoursePurchase {
  id: string
  tenantId: string
  bundleId: string
  bundleName?: string
  patientId: string
  patientName?: string
  purchaseNumber: string
  pricePaid: number
  totalSessions: number
  usedSessions: number
  remainingSessions: number
  status: string
  purchasedAt: string
  expiresAt: string | null
  notes: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface CourseUsageLog {
  id: string
  tenantId: string
  purchaseId: string
  bundleItemId: string
  serviceId: string
  serviceName: string
  doctorId: string
  doctorName: string
  patientId: string
  patientName?: string
  doctorFee: number
  feeStatus?: "pending" | "paid"
  notes: string
  usedAt: string
  createdBy: string
  createdAt: string
}

export interface DoctorFeeSummary {
  doctorId: string
  doctorName: string
  totalFee: number
  pendingFee: number
  paidFee: number
  totalSession: number
}

export interface DoctorFeeDetail {
  id: string
  source: "course" | "visit"
  date: string
  patientName: string
  serviceName: string
  doctorId: string
  doctorName: string
  fee: number
  feeStatus: "pending" | "paid"
  notes: string
  createdBy: string
}

export const courseBundleApi = {
  list: () => request<CourseBundle[]>("/api/course-bundles"),
  get: (id: string) => request<CourseBundle>(`/api/course-bundles/${id}`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (data: any) =>
    request<CourseBundle>("/api/course-bundles", { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (id: string, data: any) =>
    request<CourseBundle>(`/api/course-bundles/${id}`, { method: "PUT", body: data }),
  // Open/close a course for sale without rewriting the rest of it.
  setActive: (id: string, isActive: boolean) =>
    request<{ success: boolean; isActive: boolean }>(`/api/course-bundles/${id}/active`, { method: "PUT", body: { isActive } }),
  delete: (id: string) => request<void>(`/api/course-bundles/${id}`, { method: "DELETE" }),
}

export const coursePurchaseApi = {
  list: (params?: { patientId?: string; status?: string }) => {
    const query = new URLSearchParams()
    if (params?.patientId) query.set("patientId", params.patientId)
    if (params?.status) query.set("status", params.status)
    const q = query.toString()
    return request<CoursePurchase[]>(`/api/course-purchases${q ? "?" + q : ""}`)
  },
  get: (id: string) => request<CoursePurchase>(`/api/course-purchases/${id}`),
  create: (data: { bundleId: string; patientId: string; pricePaid: number; totalSessions: number; notes?: string; paymentMethod?: string; bankAccountId?: string; channel?: string; slipUrl?: string }) =>
    request<CoursePurchase>("/api/course-purchases", { method: "POST", body: data }),
  use: (id: string, data: { bundleItemId: string; doctorId?: string; notes?: string }) =>
    request<CourseUsageLog>(`/api/course-purchases/${id}/use`, { method: "POST", body: data }),
}

export const courseUsageLogApi = {
  list: (params?: { purchaseId?: string; doctorId?: string }) => {
    const query = new URLSearchParams()
    if (params?.purchaseId) query.set("purchaseId", params.purchaseId)
    if (params?.doctorId) query.set("doctorId", params.doctorId)
    const q = query.toString()
    return request<CourseUsageLog[]>(`/api/course-usage-logs${q ? "?" + q : ""}`)
  },
}

export const doctorFeeApi = {
  summary: (params?: { doctorId?: string; dateFrom?: string; dateTo?: string }) => {
    const query = new URLSearchParams()
    if (params?.doctorId) query.set("doctorId", params.doctorId)
    if (params?.dateFrom) query.set("dateFrom", params.dateFrom)
    if (params?.dateTo) query.set("dateTo", params.dateTo)
    const q = query.toString()
    return request<DoctorFeeSummary[]>(`/api/doctor-fees/summary${q ? "?" + q : ""}`)
  },
  // Every fee behind the summary: course sessions used and completed OPD visits.
  details: (params?: { doctorId?: string; dateFrom?: string; dateTo?: string }) => {
    const query = new URLSearchParams()
    if (params?.doctorId) query.set("doctorId", params.doctorId)
    if (params?.dateFrom) query.set("dateFrom", params.dateFrom)
    if (params?.dateTo) query.set("dateTo", params.dateTo)
    const q = query.toString()
    return request<DoctorFeeDetail[]>(`/api/doctor-fees/details${q ? "?" + q : ""}`)
  },
  // Settle all pending fees of one doctor in the period; books an expense in ERP.
  pay: (data: { doctorId: string; dateFrom?: string; dateTo?: string }) =>
    request<{ success: boolean; paid: number }>("/api/doctor-fees/pay", { method: "POST", body: data }),
}

// =============================================
// Car Showroom & Service Center
// =============================================

export interface Showroom {
  id: string; tenantId: string; name: string; address: string; phone: string; logoUrl: string; isActive: boolean; createdAt: string; updatedAt: string
}

export interface Car {
  id: string; tenantId: string; showroomId: string; showroomName?: string; brand: string; model: string; year: number; color: string
  licensePlate: string; vin: string; mileage: number; engineSize: string; fuelType: string; transmission: string
  costPrice: number; sellingPrice: number; status: string; imageUrl: string; description: string; notes: string
  createdAt: string; updatedAt: string
}

export interface CarPart {
  id: string; tenantId: string; sku: string; name: string; category: string; description: string
  costPrice: number; sellingPrice: number; currentStock: number; minStock: number; unit: string
  imageUrl: string; isActive: boolean; createdAt: string; updatedAt: string
}

export interface CarCustomer {
  id: string; tenantId: string; firstName: string; lastName: string; phone: string; email: string
  lineId: string; address: string; notes: string; createdAt: string; updatedAt: string
}

export interface CarBooking {
  id: string; tenantId: string; carId: string; carName?: string; customerId: string; customerName?: string
  bookingNumber: string; deposit: number; totalPrice: number; pickupDate: string | null; status: string
  notes: string; createdBy: string; createdAt: string; updatedAt: string
}

export interface ServiceJobItem {
  id: string; jobId: string; partId: string; partName: string; quantity: number; unitPrice: number; totalPrice: number; isLabor: boolean
}

export interface ServiceJobLog {
  id: string; jobId: string; status: string; note: string; createdBy: string; createdAt: string
}

export interface ServiceJob {
  id: string; tenantId: string; carId: string; carName?: string; customerId: string; customerName?: string
  jobNumber: string; jobType: string; title: string; description: string
  externalPlate: string; externalBrand: string; externalModel: string
  estimatedPrice: number; actualPrice: number; status: string
  startedAt: string | null; completedAt: string | null; notes: string; createdBy: string
  createdAt: string; updatedAt: string; items?: ServiceJobItem[]; logs?: ServiceJobLog[]
}

export interface CarDashboard {
  totalCars: number; availableCars: number; reservedCars: number; soldCars: number; serviceCars: number
  pendingBookings: number; activeJobs: number; totalPartsValue: number; lowStockParts: number; totalCustomers: number
}

export const showroomApi = {
  list: () => request<Showroom[]>("/api/showrooms"),
  get: (id: string) => request<Showroom>(`/api/showrooms/${id}`),
  create: (data: Partial<Showroom>) => request<Showroom>("/api/showrooms", { method: "POST", body: data }),
  update: (id: string, data: Partial<Showroom>) => request<Showroom>(`/api/showrooms/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/showrooms/${id}`, { method: "DELETE" }),
}

export const carApi = {
  list: (params?: { status?: string; brand?: string }) => {
    const q = new URLSearchParams()
    if (params?.status) q.set("status", params.status)
    if (params?.brand) q.set("brand", params.brand)
    const qs = q.toString()
    return request<Car[]>(`/api/cars${qs ? "?" + qs : ""}`)
  },
  get: (id: string) => request<Car>(`/api/cars/${id}`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (data: any) => request<Car>("/api/cars", { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (id: string, data: any) => request<Car>(`/api/cars/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/cars/${id}`, { method: "DELETE" }),
  updateStatus: (id: string, status: string) => request<void>(`/api/cars/${id}/status`, { method: "PUT", body: { status } }),
}

export const carPartApi = {
  list: () => request<CarPart[]>("/api/car-parts"),
  get: (id: string) => request<CarPart>(`/api/car-parts/${id}`),
  create: (data: Partial<CarPart>) => request<CarPart>("/api/car-parts", { method: "POST", body: data }),
  update: (id: string, data: Partial<CarPart>) => request<CarPart>(`/api/car-parts/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/car-parts/${id}`, { method: "DELETE" }),
  adjustStock: (id: string, quantity: number) => request<void>(`/api/car-parts/${id}/adjust-stock`, { method: "POST", body: { quantity } }),
}

export const carCustomerApi = {
  list: () => request<CarCustomer[]>("/api/car-customers"),
  get: (id: string) => request<CarCustomer>(`/api/car-customers/${id}`),
  create: (data: Partial<CarCustomer>) => request<CarCustomer>("/api/car-customers", { method: "POST", body: data }),
  update: (id: string, data: Partial<CarCustomer>) => request<CarCustomer>(`/api/car-customers/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/car-customers/${id}`, { method: "DELETE" }),
}

export const carBookingApi = {
  list: (params?: { status?: string }) => {
    const q = new URLSearchParams()
    if (params?.status) q.set("status", params.status)
    const qs = q.toString()
    return request<CarBooking[]>(`/api/car-bookings${qs ? "?" + qs : ""}`)
  },
  get: (id: string) => request<CarBooking>(`/api/car-bookings/${id}`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (data: any) => request<CarBooking>("/api/car-bookings", { method: "POST", body: data }),
  updateStatus: (id: string, status: string) => request<void>(`/api/car-bookings/${id}/status`, { method: "PUT", body: { status } }),
}

export const serviceJobApi = {
  list: (params?: { status?: string; jobType?: string }) => {
    const q = new URLSearchParams()
    if (params?.status) q.set("status", params.status)
    if (params?.jobType) q.set("jobType", params.jobType)
    const qs = q.toString()
    return request<ServiceJob[]>(`/api/service-jobs${qs ? "?" + qs : ""}`)
  },
  get: (id: string) => request<ServiceJob>(`/api/service-jobs/${id}`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (data: any) => request<ServiceJob>("/api/service-jobs", { method: "POST", body: data }),
  updateStatus: (id: string, status: string, note?: string) => request<void>(`/api/service-jobs/${id}/status`, { method: "PUT", body: { status, note } }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addItem: (id: string, data: any) => request<ServiceJobItem>(`/api/service-jobs/${id}/items`, { method: "POST", body: data }),
  deleteItem: (id: string, itemId: string) => request<void>(`/api/service-jobs/${id}/items/${itemId}`, { method: "DELETE" }),
}

export const carDashboardApi = {
  get: () => request<CarDashboard>("/api/car-dashboard"),
}

// =============================================
// EMR / OPD Paperless System
// =============================================

export interface AllergyAlert {
  id: string
  tenantId: string
  patientId: string
  alertType: string
  name: string
  severity: string
  reaction: string
  notes: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface OPDVisit {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  appointmentId: string
  visitNumber: string
  visitDate: string
  visitType: string
  chiefComplaint: string
  presentIllness: string
  physicalExam: string
  vitalBp: string
  vitalHr: number
  vitalTemp: number
  vitalRr: number
  vitalSpO2: number
  vitalWeight: number
  vitalHeight: number
  vitalBmi: number
  diagnosis: string
  icd10Code: string
  treatmentPlan: string
  proceduresDone: string
  doctorFee: number
  doctorFeeAuto: boolean
  status: string
  notes: string
  createdBy: string
  patientName?: string
  doctorName?: string
  createdAt: string
  updatedAt: string
}

export interface OPDVisitServiceItem {
  id: string
  visitId: string
  serviceId: string
  serviceName: string
  price: number
  doctorFee: number
  doctorFeeType: string
  notes: string
  createdAt: string
}

export interface LabResult {
  id: string
  tenantId: string
  visitId: string
  patientId: string
  testName: string
  testCategory: string
  result: string
  normalRange: string
  unit: string
  isAbnormal: boolean
  imageUrl: string
  notes: string
  testedAt: string
  createdAt: string
  updatedAt: string
}

export interface FaceChart {
  id: string
  tenantId: string
  visitId: string
  patientId: string
  templateType: string
  annotationsJson: string
  imageUrl: string
  notes: string
  createdAt: string
  updatedAt: string
}

export const allergyAlertApi = {
  list: (patientId: string) => request<AllergyAlert[]>(`/api/patients/${patientId}/alerts`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (patientId: string, data: any) => request<AllergyAlert>(`/api/patients/${patientId}/alerts`, { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (patientId: string, alertId: string, data: any) => request<AllergyAlert>(`/api/patients/${patientId}/alerts/${alertId}`, { method: "PUT", body: data }),
  delete: (patientId: string, alertId: string) => request<void>(`/api/patients/${patientId}/alerts/${alertId}`, { method: "DELETE" }),
}

export const opdVisitApi = {
  list: (params?: { date?: string; patientId?: string; status?: string }) => {
    const q = new URLSearchParams()
    if (params?.date) q.set("date", params.date)
    if (params?.patientId) q.set("patientId", params.patientId)
    if (params?.status) q.set("status", params.status)
    return request<OPDVisit[]>(`/api/opd-visits?${q.toString()}`)
  },
  get: (id: string) => request<OPDVisit>(`/api/opd-visits/${id}`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (data: any) => request<OPDVisit>("/api/opd-visits", { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (id: string, data: any) => request<OPDVisit>(`/api/opd-visits/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/opd-visits/${id}`, { method: "DELETE" }),
  updateStatus: (id: string, status: string) => request<void>(`/api/opd-visits/${id}/status`, { method: "PUT", body: { status } }),
  complete: (id: string, data?: { paymentMethod?: string; bankAccountId?: string }) =>
    request<{ success: boolean; doctorFee: number }>(`/api/opd-visits/${id}/complete`, { method: "POST", body: data }),
  listServices: (id: string) => request<OPDVisitServiceItem[]>(`/api/opd-visits/${id}/services`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  addService: (id: string, data: any) => request<OPDVisitServiceItem>(`/api/opd-visits/${id}/services`, { method: "POST", body: data }),
  deleteService: (id: string, itemId: string) => request<void>(`/api/opd-visits/${id}/services/${itemId}`, { method: "DELETE" }),
  timeline: (patientId: string) => request<OPDVisit[]>(`/api/patients/${patientId}/timeline`),
}

export const labResultApi = {
  listByVisit: (visitId: string) => request<LabResult[]>(`/api/opd-visits/${visitId}/labs`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (visitId: string, data: any) => request<LabResult>(`/api/opd-visits/${visitId}/labs`, { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (visitId: string, labId: string, data: any) => request<LabResult>(`/api/opd-visits/${visitId}/labs/${labId}`, { method: "PUT", body: data }),
  delete: (visitId: string, labId: string) => request<void>(`/api/opd-visits/${visitId}/labs/${labId}`, { method: "DELETE" }),
}

export const faceChartApi = {
  listByVisit: (visitId: string) => request<FaceChart[]>(`/api/opd-visits/${visitId}/face-charts`),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  create: (visitId: string, data: any) => request<FaceChart>(`/api/opd-visits/${visitId}/face-charts`, { method: "POST", body: data }),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  update: (visitId: string, chartId: string, data: any) => request<FaceChart>(`/api/opd-visits/${visitId}/face-charts/${chartId}`, { method: "PUT", body: data }),
  delete: (visitId: string, chartId: string) => request<void>(`/api/opd-visits/${visitId}/face-charts/${chartId}`, { method: "DELETE" }),
}

export interface VisitPhoto {
  id: string
  visitId: string
  patientId: string
  phase: "before" | "after"
  url: string
  caption: string
  createdBy: string
  createdAt: string
}

export const visitPhotoApi = {
  list: (visitId: string) => request<VisitPhoto[]>(`/api/opd-visits/${visitId}/photos`),
  create: (visitId: string, data: { phase: "before" | "after"; url: string; caption?: string }) =>
    request<VisitPhoto>(`/api/opd-visits/${visitId}/photos`, { method: "POST", body: data }),
  delete: (visitId: string, photoId: string) =>
    request<void>(`/api/opd-visits/${visitId}/photos/${photoId}`, { method: "DELETE" }),
}

// =============================================
// Medical Certificate API
// =============================================

export interface MedicalCertificate {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  visitId: string
  certificateNumber: string
  patientName: string
  patientIdCard: string
  patientDob: string
  patientAge: number
  patientGender: string
  patientPhone: string
  doctorName: string
  doctorLicenseNo: string
  diagnosis: string
  doctorOpinion: string
  chiefComplaint: string
  canWork: boolean
  restDays: number
  restStartDate: string
  restEndDate: string
  otherAdvice: string
  purpose: string
  status: string
  createdAt: string
  updatedAt: string
}

export const medicalCertificateApi = {
  list: (patientId?: string) => {
    const params = patientId ? `?patientId=${patientId}` : ""
    return request<MedicalCertificate[]>(`/api/medical-certificates${params}`)
  },
  get: (id: string) => request<MedicalCertificate>(`/api/medical-certificates/${id}`),
  create: (data: Partial<MedicalCertificate>) => request<MedicalCertificate>("/api/medical-certificates", { method: "POST", body: data }),
  delete: (id: string) => request<void>(`/api/medical-certificates/${id}`, { method: "DELETE" }),
}

// =============================================
// Referral API
// =============================================

export interface ReferralDoc {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  visitId: string
  referralNumber: string
  patientName: string
  patientAge: number
  patientGender: string
  patientAddress: string
  patientPhone: string
  insuranceInfo: string
  referToHospital: string
  chiefComplaint: string
  presentIllness: string
  chronicDiseases: string
  allergies: string
  keyFindings: string
  treatmentGiven: string
  referralReason: string
  attachments: string
  doctorName: string
  doctorLicenseNo: string
  status: string
  createdAt: string
  updatedAt: string
}

export const referralApi = {
  list: (patientId?: string) => {
    const params = patientId ? `?patientId=${patientId}` : ""
    return request<ReferralDoc[]>(`/api/referrals${params}`)
  },
  get: (id: string) => request<ReferralDoc>(`/api/referrals/${id}`),
  create: (data: Partial<ReferralDoc>) => request<ReferralDoc>("/api/referrals", { method: "POST", body: data }),
  delete: (id: string) => request<void>(`/api/referrals/${id}`, { method: "DELETE" }),
}

// =============================================
// Consent Form API
// =============================================

export interface ConsentFormDoc {
  id: string
  tenantId: string
  patientId: string
  doctorId: string
  visitId: string
  patientName: string
  consentDate: string
  procedureName: string
  procedureObjective: string
  risks: string
  alternatives: string
  afterCare: string
  isConsented: boolean
  declineReason: string
  doctorName: string
  doctorLicenseNo: string
  witnessName: string
  status: string
  createdAt: string
  updatedAt: string
}

export const consentFormApi = {
  list: (patientId?: string) => {
    const params = patientId ? `?patientId=${patientId}` : ""
    return request<ConsentFormDoc[]>(`/api/consent-forms${params}`)
  },
  get: (id: string) => request<ConsentFormDoc>(`/api/consent-forms/${id}`),
  create: (data: Partial<ConsentFormDoc>) => request<ConsentFormDoc>("/api/consent-forms", { method: "POST", body: data }),
  delete: (id: string) => request<void>(`/api/consent-forms/${id}`, { method: "DELETE" }),
}

// ========== LIS & PACS Integration ==========

export interface IntegrationAPIKey {
  id: string
  tenantId: string
  keyName: string
  keyPrefix: string
  scopes: string[]
  isActive: boolean
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface IntegrationLabResult {
  id: string
  tenantId: string
  externalId: string
  patientHn: string
  patientId: string
  visitId: string
  orderNumber: string
  testCode: string
  testName: string
  testCategory: string
  resultValue: string
  resultUnit: string
  normalRange: string
  isAbnormal: boolean
  status: string
  performedAt: string | null
  reportedBy: string
  rawData: Record<string, unknown>
  syncedToOpd: boolean
  createdAt: string
  updatedAt: string
}

export interface IntegrationPACSStudy {
  id: string
  tenantId: string
  externalId: string
  patientHn: string
  patientId: string
  visitId: string
  accessionNumber: string
  studyType: string
  studyDescription: string
  bodyPart: string
  findings: string
  impression: string
  radiologistName: string
  performedAt: string | null
  status: string
  viewerUrl: string
  imageUrls: string[]
  rawData: Record<string, unknown>
  syncedToOpd: boolean
  createdAt: string
  updatedAt: string
}

export const integrationApiKeyApi = {
  list: () => request<IntegrationAPIKey[]>("/api/integration/api-keys"),
  create: (data: { keyName: string; scopes?: string[] }) =>
    request<{ id: string; keyName: string; keyPrefix: string; scopes: string[]; apiKey: string; message: string }>(
      "/api/integration/api-keys", { method: "POST", body: data }
    ),
  delete: (id: string) => request<void>(`/api/integration/api-keys/${id}`, { method: "DELETE" }),
}

export const integrationLISApi = {
  list: () => request<IntegrationLabResult[]>("/api/integration/lis/results"),
  get: (id: string) => request<IntegrationLabResult>(`/api/integration/lis/results/${id}`),
  sync: (id: string) => request<{ success: boolean; message: string }>(`/api/integration/lis/results/${id}/sync`, { method: "POST" }),
}

export const integrationPACSApi = {
  list: () => request<IntegrationPACSStudy[]>("/api/integration/pacs/studies"),
  get: (id: string) => request<IntegrationPACSStudy>(`/api/integration/pacs/studies/${id}`),
  sync: (id: string) => request<{ success: boolean; message: string }>(`/api/integration/pacs/studies/${id}/sync`, { method: "POST" }),
}

// Platform Owner API
export interface PlatformModule {
  key: string
  label: string
  group: string
}

export interface PlatformPackage {
  id: string
  name: string
  description: string
  durationDays: number
  modules: string[]
  isActive: boolean
  isDefaultTrial: boolean
  createdAt: string
  updatedAt: string
}

export interface PlatformTenant {
  id: string
  name: string
}

export interface PlatformAccount {
  id: string
  email: string
  name: string
  role: string
  tenantId: string
  tenantName: string
  isPrimaryOwner: boolean
  platformPackageId: string
  platformPackageName: string
  platformPackageExpiresAt: string | null
  createdAt: string
}

export const platformModuleApi = {
  list: () => request<PlatformModule[]>("/api/platform/modules"),
}

export const platformPackageApi = {
  list: () => request<PlatformPackage[]>("/api/platform/packages"),

  create: (data: { name: string; description?: string; durationDays: number; modules: string[]; isActive: boolean; isDefaultTrial?: boolean }) =>
    request<PlatformPackage>("/api/platform/packages", { method: "POST", body: data }),

  update: (id: string, data: { name: string; description?: string; durationDays: number; modules: string[]; isActive: boolean; isDefaultTrial?: boolean }) =>
    request<PlatformPackage>(`/api/platform/packages/${id}`, { method: "PUT", body: data }),

  delete: (id: string) => request<void>(`/api/platform/packages/${id}`, { method: "DELETE" }),
}

export const platformTenantApi = {
  list: () => request<PlatformTenant[]>("/api/platform/tenants"),
}

export const platformAccountApi = {
  list: () => request<PlatformAccount[]>("/api/platform/accounts"),

  create: (data: { email: string; password: string; name: string; role: "owner" | "user"; tenantId?: string; packageId?: string }) =>
    request<PlatformAccount>("/api/platform/accounts", { method: "POST", body: data }),

  update: (id: string, data: { name?: string; packageId?: string }) =>
    request<PlatformAccount>(`/api/platform/accounts/${id}`, { method: "PUT", body: data }),

  renew: (id: string) =>
    request<PlatformAccount>(`/api/platform/accounts/${id}/renew`, { method: "POST" }),

  delete: (id: string) => request<void>(`/api/platform/accounts/${id}`, { method: "DELETE" }),
}

// =============================================
// Thai Traditional Medicine (TTM) Module
// =============================================

export interface TTMRecord {
  id: string
  tenantId: string
  patientId: string
  recordNumber: string
  visitDate: string
  chiefComplaint: string
  presentIllness: string
  ttmHistory: string
  dominantElement: string
  ttmSymptoms: string
  diagnosis: string
  diseaseGroup: string
  soapSubjective: string
  soapObjective: string
  soapAssessment: string
  soapPlan: string
  status: string
  notes: string
  createdBy: string
  patientName?: string
  images?: TTMRecordImage[]
  createdAt: string
  updatedAt: string
}

export interface TTMRecordImage {
  id: string
  recordId: string
  imageUrl: string
  caption: string
  sortOrder: number
  createdAt: string
}

export interface TTMTreatmentType {
  id: string
  tenantId: string
  name: string
  category: string
  defaultDurationMin: number
  price: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface TTMTreatment {
  id: string
  tenantId: string
  recordId: string
  patientId: string
  treatmentTypeId: string
  treatmentName?: string
  durationMin: number
  positions: string
  therapistId: string
  therapistName?: string
  notes: string
  treatedAt: string
  patientName?: string
  createdAt: string
  updatedAt: string
}

export interface TTMHerb {
  id: string
  tenantId: string
  name: string
  thaiName: string
  properties: string
  unit: string
  stock: number
  minStock: number
  expiryDate?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface TTMFormulaItem {
  id?: string
  formulaId?: string
  herbId: string
  herbName?: string
  amount: number
  unit: string
}

export interface TTMFormula {
  id: string
  tenantId: string
  name: string
  formulaType: string
  indication: string
  usageInstruction: string
  isActive: boolean
  items?: TTMFormulaItem[]
  createdAt: string
  updatedAt: string
}

export interface TTMPrescriptionItem {
  id?: string
  prescriptionId?: string
  formulaId: string
  formulaName?: string
  herbId: string
  herbName?: string
  amount: number
  adjustedAmount: number
  unit: string
  usageInstruction: string
}

export interface TTMPrescription {
  id: string
  tenantId: string
  recordId: string
  patientId: string
  doctorId: string
  status: string
  notes: string
  items?: TTMPrescriptionItem[]
  patientName?: string
  createdAt: string
  updatedAt: string
}

export interface TTMPackageItem {
  id?: string
  packageId?: string
  treatmentTypeId: string
  treatmentName?: string
  sessions: number
  sortOrder: number
}

export interface TTMPackage {
  id: string
  tenantId: string
  name: string
  description: string
  originalPrice: number
  sellingPrice: number
  totalSessions: number
  validityDays: number
  isActive: boolean
  items?: TTMPackageItem[]
  createdAt: string
  updatedAt: string
}

export interface TTMPackagePurchase {
  id: string
  tenantId: string
  packageId: string
  packageName?: string
  patientId: string
  patientName?: string
  purchaseNumber: string
  pricePaid: number
  totalSessions: number
  usedSessions: number
  remainingSessions: number
  status: string
  purchasedAt: string
  expiresAt?: string | null
  notes: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface TTMPackageUsageLog {
  id: string
  tenantId: string
  purchaseId: string
  packageItemId: string
  treatmentTypeId: string
  treatmentName: string
  therapistId: string
  patientId: string
  patientName?: string
  notes: string
  usedAt: string
  createdBy: string
  createdAt: string
}

export interface TTMAppointment {
  id: string
  tenantId: string
  patientId: string
  appointmentType: string
  appointmentDate: string
  startTime: string
  endTime: string
  packagePurchaseId: string
  therapistId: string
  status: string
  notes: string
  patientName?: string
  createdAt: string
  updatedAt: string
}

export interface TTMAssessment {
  id: string
  tenantId: string
  patientId: string
  recordId: string
  treatmentId: string
  phase: string
  painScore: number
  romData: string
  notes: string
  assessedAt: string
  patientName?: string
  createdAt: string
  updatedAt: string
}

export interface TTMAssessmentCompare {
  pre: TTMAssessment | null
  post: TTMAssessment | null
}

export const ttmRecordApi = {
  list: (date?: string, patientId?: string) => {
    const params = new URLSearchParams()
    if (date) params.set("date", date)
    if (patientId) params.set("patientId", patientId)
    return request<TTMRecord[]>(`/api/ttm/records?${params.toString()}`)
  },
  get: (id: string) => request<TTMRecord>(`/api/ttm/records/${id}`),
  create: (data: Partial<TTMRecord>) => request<TTMRecord>("/api/ttm/records", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMRecord>) => request<TTMRecord>(`/api/ttm/records/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/records/${id}`, { method: "DELETE" }),
  listImages: (recordId: string) => request<TTMRecordImage[]>(`/api/ttm/records/${recordId}/images`),
  addImage: (recordId: string, data: { imageUrl: string; caption?: string; sortOrder?: number }) =>
    request<TTMRecordImage>(`/api/ttm/records/${recordId}/images`, { method: "POST", body: data }),
  deleteImage: (recordId: string, imageId: string) =>
    request<void>(`/api/ttm/records/${recordId}/images/${imageId}`, { method: "DELETE" }),
}

export const ttmTreatmentTypeApi = {
  list: () => request<TTMTreatmentType[]>("/api/ttm/treatment-types"),
  create: (data: Partial<TTMTreatmentType>) => request<TTMTreatmentType>("/api/ttm/treatment-types", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMTreatmentType>) => request<TTMTreatmentType>(`/api/ttm/treatment-types/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/treatment-types/${id}`, { method: "DELETE" }),
}

export const ttmTreatmentApi = {
  list: (patientId?: string, recordId?: string) => {
    const params = new URLSearchParams()
    if (patientId) params.set("patientId", patientId)
    if (recordId) params.set("recordId", recordId)
    return request<TTMTreatment[]>(`/api/ttm/treatments?${params.toString()}`)
  },
  get: (id: string) => request<TTMTreatment>(`/api/ttm/treatments/${id}`),
  create: (data: Partial<TTMTreatment>) => request<TTMTreatment>("/api/ttm/treatments", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMTreatment>) => request<TTMTreatment>(`/api/ttm/treatments/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/treatments/${id}`, { method: "DELETE" }),
}

export const ttmHerbApi = {
  list: () => request<TTMHerb[]>("/api/ttm/herbs"),
  create: (data: Partial<TTMHerb>) => request<TTMHerb>("/api/ttm/herbs", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMHerb>) => request<TTMHerb>(`/api/ttm/herbs/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/herbs/${id}`, { method: "DELETE" }),
  listLowStock: () => request<TTMHerb[]>("/api/ttm/herbs/low-stock"),
  listExpiring: (days?: number) => request<TTMHerb[]>(`/api/ttm/herbs/expiring?days=${days ?? 30}`),
  adjustStock: (id: string, delta: number) => request<{ success: boolean }>(`/api/ttm/herbs/${id}/adjust-stock`, { method: "POST", body: { delta } }),
}

export const ttmFormulaApi = {
  list: (type?: string) => request<TTMFormula[]>(`/api/ttm/formulas${type ? `?type=${type}` : ""}`),
  get: (id: string) => request<TTMFormula>(`/api/ttm/formulas/${id}`),
  create: (data: Partial<TTMFormula> & { items?: TTMFormulaItem[] }) => request<TTMFormula>("/api/ttm/formulas", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMFormula> & { items?: TTMFormulaItem[] }) => request<TTMFormula>(`/api/ttm/formulas/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/formulas/${id}`, { method: "DELETE" }),
}

export const ttmPrescriptionApi = {
  list: (patientId?: string) => request<TTMPrescription[]>(`/api/ttm/prescriptions${patientId ? `?patientId=${patientId}` : ""}`),
  get: (id: string) => request<TTMPrescription>(`/api/ttm/prescriptions/${id}`),
  create: (data: Partial<TTMPrescription> & { items?: TTMPrescriptionItem[] }) => request<TTMPrescription>("/api/ttm/prescriptions", { method: "POST", body: data }),
  updateStatus: (id: string, status: string) => request<{ success: boolean }>(`/api/ttm/prescriptions/${id}/status`, { method: "PUT", body: { status } }),
}

export const ttmPackageApi = {
  list: () => request<TTMPackage[]>("/api/ttm/packages"),
  get: (id: string) => request<TTMPackage>(`/api/ttm/packages/${id}`),
  create: (data: Partial<TTMPackage> & { items?: TTMPackageItem[] }) => request<TTMPackage>("/api/ttm/packages", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMPackage> & { items?: TTMPackageItem[] }) => request<TTMPackage>(`/api/ttm/packages/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/packages/${id}`, { method: "DELETE" }),
}

export const ttmPackagePurchaseApi = {
  list: (patientId?: string, status?: string) => {
    const params = new URLSearchParams()
    if (patientId) params.set("patientId", patientId)
    if (status) params.set("status", status)
    return request<TTMPackagePurchase[]>(`/api/ttm/package-purchases?${params.toString()}`)
  },
  get: (id: string) => request<TTMPackagePurchase>(`/api/ttm/package-purchases/${id}`),
  create: (data: { packageId: string; patientId: string; pricePaid?: number; notes?: string; createdBy?: string }) =>
    request<TTMPackagePurchase>("/api/ttm/package-purchases", { method: "POST", body: data }),
  useSession: (id: string, data: { packageItemId?: string; therapistId?: string; notes?: string; createdBy?: string }) =>
    request<TTMPackageUsageLog>(`/api/ttm/package-purchases/${id}/use`, { method: "POST", body: data }),
}

export const ttmPackageUsageLogApi = {
  list: (purchaseId?: string) => request<TTMPackageUsageLog[]>(`/api/ttm/package-usage-logs${purchaseId ? `?purchaseId=${purchaseId}` : ""}`),
}

export const ttmAppointmentApi = {
  list: (date?: string, type?: string) => {
    const params = new URLSearchParams()
    if (date) params.set("date", date)
    if (type) params.set("type", type)
    return request<TTMAppointment[]>(`/api/ttm/appointments?${params.toString()}`)
  },
  get: (id: string) => request<TTMAppointment>(`/api/ttm/appointments/${id}`),
  create: (data: Partial<TTMAppointment>) => request<TTMAppointment>("/api/ttm/appointments", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMAppointment>) => request<TTMAppointment>(`/api/ttm/appointments/${id}`, { method: "PUT", body: data }),
  updateStatus: (id: string, status: string) => request<{ success: boolean }>(`/api/ttm/appointments/${id}/status`, { method: "PUT", body: { status } }),
  delete: (id: string) => request<void>(`/api/ttm/appointments/${id}`, { method: "DELETE" }),
}

export const ttmAssessmentApi = {
  list: (patientId?: string, recordId?: string, phase?: string) => {
    const params = new URLSearchParams()
    if (patientId) params.set("patientId", patientId)
    if (recordId) params.set("recordId", recordId)
    if (phase) params.set("phase", phase)
    return request<TTMAssessment[]>(`/api/ttm/assessments?${params.toString()}`)
  },
  get: (id: string) => request<TTMAssessment>(`/api/ttm/assessments/${id}`),
  create: (data: Partial<TTMAssessment>) => request<TTMAssessment>("/api/ttm/assessments", { method: "POST", body: data }),
  update: (id: string, data: Partial<TTMAssessment>) => request<TTMAssessment>(`/api/ttm/assessments/${id}`, { method: "PUT", body: data }),
  delete: (id: string) => request<void>(`/api/ttm/assessments/${id}`, { method: "DELETE" }),
  compare: (patientId: string, recordId?: string) =>
    request<TTMAssessmentCompare>(`/api/ttm/assessments/compare?patientId=${patientId}${recordId ? `&recordId=${recordId}` : ""}`),
}

export default {
  auth: authApi,
  lineAccount: lineAccountApi,
  inbox: inboxApi,
  admin: adminApi,
  tiktokShop: tiktokShopApi,
  user: userApi,
  package: packageApi,
  knowledge: knowledgeApi,
  aiSettings: aiSettingsApi,
  followUpFlow: followUpFlowApi,
  paymentStatus: paymentStatusApi,
  greetingMessage: greetingMessageApi,
  greetingFlow: greetingFlowApi,
  aiKnowledge: aiKnowledgeApi,
  product: productApi,
  companyInfo: companyInfoApi,
  document: documentApi,
  booking: bookingApi,
  google: googleApi,
  patient: patientApi,
  doctor: doctorApi,
  clinicService: clinicServiceApi,
  appointment: appointmentApi,
  treatment: treatmentApi,
  medication: medicationApi,
  prescription: prescriptionApi,
  therapist: therapistApi,
  spaService: spaServiceApi,
  spaBranch: spaBranchApi,
  spaRoom: spaRoomApi,
  spaBooking: spaBookingApi,
  spaBilling: spaBillingApi,
  spaMembership: spaMembershipApi,
  spaPackage: spaPackageApi,
  spaReview: spaReviewApi,
  financeCategory: financeCategoryApi,
  bankAccount: bankAccountApi,
  finance: financeApi,
  payment: paymentApi,
  inventoryCategory: inventoryCategoryApi,
  inventory: inventoryApi,
  stockMovement: stockMovementApi,
  stockCount: stockCountApi,
  crmSegment: crmSegmentApi,
  crmCustomer: crmCustomerApi,
  crmActivity: crmActivityApi,
  loyaltyTier: loyaltyTierApi,
  loyalty: loyaltyApi,
  courseBundle: courseBundleApi,
  coursePurchase: coursePurchaseApi,
  courseUsageLog: courseUsageLogApi,
  doctorFee: doctorFeeApi,
  showroom: showroomApi,
  car: carApi,
  carPart: carPartApi,
  carCustomer: carCustomerApi,
  carBooking: carBookingApi,
  serviceJob: serviceJobApi,
  carDashboard: carDashboardApi,
  allergyAlert: allergyAlertApi,
  opdVisit: opdVisitApi,
  labResult: labResultApi,
  faceChart: faceChartApi,
  medicalCertificate: medicalCertificateApi,
  referral: referralApi,
  consentForm: consentFormApi,
  integrationApiKey: integrationApiKeyApi,
  integrationLIS: integrationLISApi,
  integrationPACS: integrationPACSApi,
  platformModule: platformModuleApi,
  platformPackage: platformPackageApi,
  platformTenant: platformTenantApi,
  platformAccount: platformAccountApi,
  ttmRecord: ttmRecordApi,
  ttmTreatmentType: ttmTreatmentTypeApi,
  ttmTreatment: ttmTreatmentApi,
  ttmHerb: ttmHerbApi,
  ttmFormula: ttmFormulaApi,
  ttmPrescription: ttmPrescriptionApi,
  ttmPackage: ttmPackageApi,
  ttmPackagePurchase: ttmPackagePurchaseApi,
  ttmPackageUsageLog: ttmPackageUsageLogApi,
  ttmAppointment: ttmAppointmentApi,
  ttmAssessment: ttmAssessmentApi,
}
