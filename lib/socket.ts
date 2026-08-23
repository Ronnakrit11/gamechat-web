import { getToken } from "./auth"

type MessageHandler = (data: unknown) => void

interface SocketMessage {
  type: string
  payload: unknown
}

class WebSocketClient {
  private ws: WebSocket | null = null
  private url: string
  private handlers: Map<string, Set<MessageHandler>> = new Map()
  private reconnectAttempts = 0
  private baseReconnectDelay = 1000
  private maxReconnectDelay = 30000
  private isConnecting = false
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null

  constructor(url?: string) {
    // Deployments sometimes set NEXT_PUBLIC_WS_URL to the bare host
    // (e.g. "wss://host") without the "/ws" path the backend actually
    // listens on, which makes every connection fail with close code 1006
    // and retry forever. Normalize so either form works.
    const base = (url || process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3002/ws").replace(/\/+$/, "")
    this.url = base.endsWith("/ws") ? base : `${base}/ws`

    if (typeof window !== "undefined") {
      // Recover quickly when the tab regains focus or the network comes back,
      // instead of waiting for the next scheduled backoff attempt.
      window.addEventListener("online", () => this.connect().catch(() => {}))
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          this.connect().catch(() => {})
        }
      })
    }
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        resolve()
        return
      }

      if (this.isConnecting) {
        resolve()
        return
      }

      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer)
        this.reconnectTimer = null
      }

      this.isConnecting = true
      const token = getToken()

      // Don't try to connect without a token
      if (!token) {
        this.isConnecting = false
        reject(new Error("No token available"))
        return
      }

      try {
        this.ws = new WebSocket(`${this.url}?token=${token}`)

        this.ws.onopen = () => {
          console.log("WebSocket connected")
          this.isConnecting = false
          this.reconnectAttempts = 0
          resolve()
        }

        this.ws.onmessage = (event) => {
          try {
            console.log("[WS] Raw message received:", event.data)
            const message: SocketMessage = JSON.parse(event.data)
            console.log("[WS] Parsed message:", message.type, message.payload)
            this.handleMessage(message)
          } catch (error) {
            console.error("[WS] Failed to parse message:", error)
          }
        }

        this.ws.onclose = (event) => {
          console.log("WebSocket disconnected:", event.code, event.reason)
          this.isConnecting = false
          this.attemptReconnect()
        }

        this.ws.onerror = (error) => {
          console.error("WebSocket error:", error)
          this.isConnecting = false
          reject(error)
        }
      } catch (error) {
        this.isConnecting = false
        reject(error)
      }
    })
  }

  private attemptReconnect(): void {
    // Keep retrying indefinitely — losing the socket must never require a
    // manual page refresh to get realtime messages flowing again.
    if (this.reconnectTimer) return

    this.reconnectAttempts++
    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    )

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`)

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.connect().catch(console.error)
    }, delay)
  }

  private handleMessage(message: SocketMessage): void {
    console.log("[WS] handleMessage called with type:", message.type)
    console.log("[WS] Registered handlers:", Array.from(this.handlers.keys()))
    
    const handlers = this.handlers.get(message.type)
    if (handlers) {
      console.log("[WS] Found", handlers.size, "handlers for type:", message.type)
      handlers.forEach((handler) => handler(message.payload))
    } else {
      console.log("[WS] No handlers found for type:", message.type)
    }

    // Also emit to wildcard handlers
    const wildcardHandlers = this.handlers.get("*")
    if (wildcardHandlers) {
      wildcardHandlers.forEach((handler) => handler(message))
    }
  }

  on(type: string, handler: MessageHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set())
    }
    this.handlers.get(type)!.add(handler)

    // Return unsubscribe function
    return () => {
      this.handlers.get(type)?.delete(handler)
    }
  }

  off(type: string, handler: MessageHandler): void {
    this.handlers.get(type)?.delete(handler)
  }

  send(type: string, payload: unknown): void {
    if (this.ws?.readyState !== WebSocket.OPEN) {
      console.warn("WebSocket is not connected")
      return
    }

    this.ws.send(JSON.stringify({ type, payload }))
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.handlers.clear()
  }

  get isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }
}

// Singleton instance
let socketInstance: WebSocketClient | null = null

export function getSocket(): WebSocketClient {
  if (!socketInstance) {
    socketInstance = new WebSocketClient()
  }
  return socketInstance
}

// Event types
export const SocketEvents = {
  NEW_MESSAGE: "new_message",
  MESSAGE_STATUS: "message_status",
  CONVERSATION_UPDATE: "conversation_update",
  TYPING: "typing",
  ONLINE_STATUS: "online_status",
} as const

export type SocketEventType = (typeof SocketEvents)[keyof typeof SocketEvents]

export default WebSocketClient
