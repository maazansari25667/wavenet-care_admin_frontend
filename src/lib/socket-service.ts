import { io, type Socket } from "socket.io-client"

class SocketService {
  private socket: Socket | null = null
  private reconnectAttempts = 0
  private maxReconnectAttempts = 5
  private reconnectDelay = 1000
  private listeners: Map<string, Set<Function>> = new Map()

  connect(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve(this.socket)
        return
      }

      const serverUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:8000"

      this.socket = io(serverUrl, {
        transports: ["websocket", "polling"],
        timeout: 20000,
        forceNew: true,
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: this.reconnectDelay,
      })


      this.socket.on("connect", () => {
        console.log("✨ Connected to Agent Socket!")
        this.reconnectAttempts = 0
        
        // Get user data and send as manager connection
        const userData = localStorage.getItem("user")
        if (userData) {
          try {
            const user = JSON.parse(userData)
            this.socket && this.socket.emit("manager:connect", { user })
            console.log("✨ Sent manager:connect with user data")
          } catch (error) {
            console.error("Error parsing user data:", error)
          }
        }
        
        resolve(this.socket!)
      })

      this.socket.on("connect_error", (error) => {
        console.error("Socket.IO connection error:", error)
        this.handleReconnection()
        reject(error)
      })

      this.socket.on("disconnect", (reason) => {
        console.log("Socket.IO disconnected:", reason)
        if (reason === "io server disconnect") {
          // Server initiated disconnect, reconnect manually
          this.handleReconnection()
        }
      })

      this.socket.on("reconnect", (attemptNumber) => {
        console.log(`Socket.IO reconnected after ${attemptNumber} attempts`)
        this.reconnectAttempts = 0
      })

      this.socket.on("reconnect_error", (error) => {
        console.error("Socket.IO reconnection error:", error)
        this.reconnectAttempts++
      })

      this.socket.on("reconnect_failed", () => {
        console.error("Socket.IO failed to reconnect after maximum attempts")
      })

      // Set up agent status listeners - using your backend event name
      this.setupAgentStatusListeners()
    })
  }

  private setupAgentStatusListeners() {
    if (!this.socket) return

    // Listen to backend events and map them to hook events
    this.socket.on("agent:update", (agent: any) => {
      console.log("✨ Received agent update:", agent)
      this.notifyListeners("agent:status", agent)
    })
    
    this.socket.on("agent:init", (agents: any) => {
      console.log("✨ Received agent init:", agents)
      this.notifyListeners("agent:init", agents)
    })
  }

  private handleReconnection() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        this.reconnectAttempts++
        this.connect().catch(console.error)
      }, this.reconnectDelay * Math.pow(2, this.reconnectAttempts))
    }
  }

  private notifyListeners(event: string, data: any) {
    const eventListeners = this.listeners.get(event)
    if (eventListeners) {
      eventListeners.forEach((callback) => {
        try {
          callback(data)
        } catch (error) {
          console.error(`Error in socket listener for ${event}:`, error)
        }
      })
    }
  }

  subscribe(event: string, callback: Function): () => void {
    console.log("✨ Subscribed to event:", event)
    if (!this.listeners.has(event)) {
      console.log("✨ No listeners for event:", event)
      this.listeners.set(event, new Set())
    }
    console.log("✨ Subscribed to event:", event)
    this.listeners.get(event)!.add(callback)

    // Return unsubscribe function
    return () => {
      const eventListeners = this.listeners.get(event)
      if (eventListeners) {
        eventListeners.delete(callback)
        if (eventListeners.size === 0) {
          this.listeners.delete(event)
        }
      }
    }
  }

  emit(event: string, data?: any) {
    if (this.socket?.connected) {
      this.socket.emit(event, data)
    } else {
      console.warn("Socket not connected, cannot emit event:", event)
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    this.listeners.clear()
  }

  isConnected(): boolean {
    return this.socket?.connected || false
  }
}

export const socketService = new SocketService()

