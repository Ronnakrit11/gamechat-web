"use client"

import * as React from "react"
import { ChatList } from "@/components/chat-list"
import { ChatRoom } from "@/components/chat-room"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useInboxStore, type Conversation, type Message } from "@/store/inbox.store"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import { inboxApi, lineAccountApi, facebookPageApi, tagApi, type LineAccount, type FacebookPage, type Tag } from "@/lib/api"
import { getSocket, SocketEvents } from "@/lib/socket"
import { useIsMobile } from "@/hooks/use-mobile"

export default function InboxPage() {
  const {
    selectedConversation,
    setSelectedConversation,
    conversations,
    setConversations,
    addMessage,
    addOrUpdateConversation,
    setLoading,
    isLoading,
    conversationsVersion
  } = useInboxStore()

  const [lineAccounts, setLineAccounts] = React.useState<LineAccount[]>([])
  const [facebookPages, setFacebookPages] = React.useState<FacebookPage[]>([])
  const [tags, setTags] = React.useState<Tag[]>([])
  const isMobile = useIsMobile()

  const fetchTags = React.useCallback(async () => {
    const response = await tagApi.list()
    if (response.data) {
      setTags(response.data)
    }
  }, [])

  // Use refs to avoid stale closures in WebSocket handlers
  const addMessageRef = React.useRef(addMessage)
  const addOrUpdateConversationRef = React.useRef(addOrUpdateConversation)
  React.useEffect(() => {
    addMessageRef.current = addMessage
    addOrUpdateConversationRef.current = addOrUpdateConversation
  }, [addMessage, addOrUpdateConversation])

  // Fetch conversations and line accounts on mount
  React.useEffect(() => {
    const fetchData = async () => {
      setLoading(true)
      try {
        const [convResponse, accountsResponse, fbResponse, tagsResponse] = await Promise.all([
          inboxApi.listConversations(),
          lineAccountApi.list(),
          facebookPageApi.list(),
          tagApi.list()
        ])

        console.log("[Inbox] API response:", convResponse.data)
        if (convResponse.data?.conversations) {
          const convs = convResponse.data.conversations.map((c) => {
            console.log("[Inbox] Conversation:", c.id, "name:", c.customerName, "unreadCount:", c.unreadCount, "tags:", c.tags)
            return {
              ...c,
              messages: [],
              lastMessageAt: c.lastMessageAt ? new Date(c.lastMessageAt) : undefined,
              platform: c.platform || "line",
              unreadCount: c.unreadCount || 0,
              tags: c.tags || [],
            }
          }) as Conversation[]
          setConversations(convs)
        }

        if (accountsResponse.data) {
          setLineAccounts(accountsResponse.data)
        }
        if (fbResponse.data) {
          setFacebookPages(fbResponse.data)
        }

        if (tagsResponse.data) {
          setTags(tagsResponse.data)
        }
      } catch (error) {
        console.error("Failed to fetch data:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [setConversations, setLoading])

  // Connect WebSocket for real-time updates
  React.useEffect(() => {
    const ws = getSocket()
    console.log("[Inbox] Setting up WebSocket handlers")

    const handleNewMessage = (data: unknown) => {
      console.log("[Inbox] new_message received:", data)
      const payload = data as { conversationId: string; message: Message }
      addMessageRef.current(payload.conversationId, {
        ...payload.message,
        timestamp: new Date(payload.message.timestamp),
      })
    }

    const handleConversationUpdate = (data: unknown) => {
      console.log("[Inbox] conversation_update received:", data)
      const payload = data as Partial<Conversation> & { id: string }
      addOrUpdateConversationRef.current({
        ...payload,
        lastMessageAt: payload.lastMessageAt ? new Date(payload.lastMessageAt as unknown as string) : undefined,
      })
    }

    const unsubscribeMessage = ws.on(SocketEvents.NEW_MESSAGE, handleNewMessage)
    const unsubscribeConversation = ws.on(SocketEvents.CONVERSATION_UPDATE, handleConversationUpdate)
    console.log("[Inbox] WebSocket handlers registered")

    ws.connect().catch(console.error)

    return () => {
      console.log("[Inbox] Cleaning up WebSocket handlers")
      unsubscribeMessage()
      unsubscribeConversation()
    }
  }, []) // Remove dependencies to prevent re-registering

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbPage>Inbox</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      {isMobile ? (
        <div className="flex-1 overflow-hidden flex flex-col">
          {selectedConversation ? (
            <ChatRoom conversation={selectedConversation} />
          ) : (
            <ChatList
              conversations={conversations}
              selectedId={undefined}
              onSelect={setSelectedConversation}
              lineAccounts={lineAccounts}
              facebookPages={facebookPages}
              tags={tags}
              onTagsChange={fetchTags}
            />
          )}
        </div>
      ) : (
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          <ResizablePanel defaultSize={20} minSize={15} maxSize={30} className="max-w-[260px]">
            <ChatList
              conversations={conversations}
              selectedId={selectedConversation?.id}
              onSelect={setSelectedConversation}
              lineAccounts={lineAccounts}
              facebookPages={facebookPages}
              tags={tags}
              onTagsChange={fetchTags}
            />
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={80}>
            {selectedConversation ? (
              <ChatRoom conversation={selectedConversation} />
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">
                Select a conversation to start chatting
              </div>
            )}
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </>
  )
}
