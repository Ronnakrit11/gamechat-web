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
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private isConnecting = false

  constructor(url?: string) {
    this.url = url || process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3002/ws"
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
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log("Max reconnect attempts reached")
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1)

    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`)

    setTimeout(() => {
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
