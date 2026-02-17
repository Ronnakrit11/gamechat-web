"use client"

import * as React from "react"
import { useParams } from "next/navigation"
import { ChatRoom } from "@/components/chat-room"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useInboxStore } from "@/store/inbox.store"

export default function ChatRoomPage() {
  const params = useParams()
  const { conversations, setSelectedConversation } = useInboxStore()
  
  const conversation = React.useMemo(() => {
    return conversations.find((c) => c.id === params.id)
  }, [conversations, params.id])

  React.useEffect(() => {
    if (conversation) {
      setSelectedConversation(conversation)
    }
  }, [conversation, setSelectedConversation])

  if (!conversation) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Conversation not found
      </div>
    )
  }

  return (
    <>
      <header className="bg-background sticky top-0 flex shrink-0 items-center gap-2 border-b p-4">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem className="hidden md:block">
              <BreadcrumbLink href="/inbox">Inbox</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="hidden md:block" />
            <BreadcrumbItem>
              <BreadcrumbPage>{conversation.customerName}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </header>

      <ChatRoom conversation={conversation} />
    </>
  )
}
