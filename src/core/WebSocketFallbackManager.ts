import { EventManager } from './EventManager'

export interface WebSocketFallbackConfig {
  serverUrl: string
  reconnectInterval: number
  maxReconnectAttempts: number
  heartbeatInterval: number
  messageQueueSize: number
  enableCompression: boolean
  enableLogging: boolean
}

export interface FallbackMessage {
  id: string
  type: 'game-data' | 'player-action' | 'chat-message' | 'heartbeat' | 'system'
  from: string
  to: string | 'broadcast'
  data: any
  timestamp: number
  sequence: number
  priority: 'high' | 'normal' | 'low'
  retryCount: number
}

export interface ConnectionFallbackStats {
  totalMessages: number
  messagesSent: number
  messagesReceived: number
  messagesFailed: number
  averageLatency: number
  connectionUptime: number
  fallbackActivations: number
  lastFallbackTime: number
  queueSize: number
}

export interface ServerRelayInfo {
  serverId: string
  region: string
  capacity: number
  currentLoad: number
  latency: number
  isHealthy: boolean
}

export class WebSocketFallbackManager {
  private static instance: WebSocketFallbackManager
  private eventManager: EventManager
  private config: WebSocketFallbackConfig
  private websocket: WebSocket | null = null
  private isConnected: boolean = false
  private isFallbackActive: boolean = false
  private messageQueue: FallbackMessage[] = []
  private stats: ConnectionFallbackStats
  private reconnectTimer: NodeJS.Timeout | null = null
  private heartbeatTimer: NodeJS.Timeout | null = null
  private reconnectAttempts: number = 0
  private connectionStartTime: number = 0
  private messageIdCounter: number = 0
  private serverRelayInfo: ServerRelayInfo | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeFallbackManager()
  }

  public static getInstance(eventManager?: EventManager): WebSocketFallbackManager {
    if (!WebSocketFallbackManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first WebSocketFallbackManager instantiation')
      }
      WebSocketFallbackManager.instance = new WebSocketFallbackManager(eventManager)
    }
    return WebSocketFallbackManager.instance
  }

  private getDefaultConfig(): WebSocketFallbackConfig {
    return {
      serverUrl: 'ws://localhost:8080/fallback',
      reconnectInterval: 3000,
      maxReconnectAttempts: 5,
      heartbeatInterval: 2000,
      messageQueueSize: 1000,
      enableCompression: true,
      enableLogging: true
    }
  }

  private getDefaultStats(): ConnectionFallbackStats {
    return {
      totalMessages: 0,
      messagesSent: 0,
      messagesReceived: 0,
      messagesFailed: 0,
      averageLatency: 0,
      connectionUptime: 0,
      fallbackActivations: 0,
      lastFallbackTime: 0,
      queueSize: 0
    }
  }

  private initializeFallbackManager(): void {
    try {
      this.log('WebSocket Fallback Manager initialized', 'info')
      
      this.eventManager.emit('websocket-fallback:initialized', {
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`WebSocket Fallback Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('websocket-fallback:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  public async connectToFallbackServer(): Promise<boolean> {
    try {
      if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
        this.log('Already connected to fallback server', 'warn')
        return true
      }

      this.websocket = new WebSocket(this.config.serverUrl)
      
      this.websocket.onopen = () => {
        this.isConnected = true
        this.connectionStartTime = Date.now()
        this.reconnectAttempts = 0
        this.stats.fallbackActivations++
        this.stats.lastFallbackTime = Date.now()

        this.log('Connected to WebSocket fallback server', 'info')
        
        this.eventManager.emit('websocket-fallback:connected', {
          serverUrl: this.config.serverUrl,
          timestamp: Date.now()
        })

        // Start heartbeat
        this.startHeartbeat()
        
        // Process queued messages
        this.processMessageQueue()
      }

      this.websocket.onmessage = (event) => {
        this.handleServerMessage(event.data)
      }

      this.websocket.onclose = (event) => {
        this.isConnected = false
        this.stopHeartbeat()
        
        this.log(`WebSocket fallback connection closed: ${event.code} - ${event.reason}`, 'warn')
        
        this.eventManager.emit('websocket-fallback:disconnected', {
          code: event.code,
          reason: event.reason,
          timestamp: Date.now()
        })

        // Attempt reconnection if not a clean close
        if (event.code !== 1000 && this.reconnectAttempts < this.config.maxReconnectAttempts) {
          this.scheduleReconnect()
        }
      }

      this.websocket.onerror = (error) => {
        this.log(`WebSocket fallback error: ${error}`, 'error')
        this.stats.messagesFailed++
        
        this.eventManager.emit('websocket-fallback:error', {
          error: error,
          timestamp: Date.now()
        })
      }

      return true
    } catch (error) {
      this.log(`Failed to connect to WebSocket fallback server: ${error}`, 'error')
      return false
    }
  }

  public activateFallback(): void {
    if (!this.isFallbackActive) {
      this.isFallbackActive = true
      this.stats.fallbackActivations++
      this.stats.lastFallbackTime = Date.now()
      
      this.log('WebSocket fallback activated', 'info')
      
      this.eventManager.emit('websocket-fallback:activated', {
        timestamp: Date.now()
      })

      // Connect to fallback server if not already connected
      if (!this.isConnected) {
        this.connectToFallbackServer()
      }
    }
  }

  public deactivateFallback(): void {
    if (this.isFallbackActive) {
      this.isFallbackActive = false
      
      this.log('WebSocket fallback deactivated', 'info')
      
      this.eventManager.emit('websocket-fallback:deactivated', {
        timestamp: Date.now()
      })
    }
  }

  public sendMessage(message: Omit<FallbackMessage, 'id' | 'timestamp' | 'sequence' | 'retryCount'>): boolean {
    try {
      const fallbackMessage: FallbackMessage = {
        ...message,
        id: this.generateMessageId(),
        timestamp: Date.now(),
        sequence: this.messageIdCounter++,
        retryCount: 0
      }

      this.stats.totalMessages++

      if (this.isConnected && this.websocket?.readyState === WebSocket.OPEN) {
        // Send immediately if connected
        this.sendMessageImmediate(fallbackMessage)
      } else {
        // Queue message if not connected
        this.queueMessage(fallbackMessage)
        
        // Try to connect if fallback is active
        if (this.isFallbackActive && !this.isConnected) {
          this.connectToFallbackServer()
        }
      }

      return true
    } catch (error) {
      this.log(`Failed to send message: ${error}`, 'error')
      this.stats.messagesFailed++
      return false
    }
  }

  private sendMessageImmediate(message: FallbackMessage): void {
    try {
      if (this.websocket && this.websocket.readyState === WebSocket.OPEN) {
        const messageData = this.config.enableCompression 
          ? this.compressMessage(message)
          : JSON.stringify(message)
        
        this.websocket.send(messageData)
        this.stats.messagesSent++
        
        this.log(`Message sent via WebSocket fallback: ${message.type}`, 'info')
        
        this.eventManager.emit('websocket-fallback:message:sent', {
          messageId: message.id,
          type: message.type,
          timestamp: Date.now()
        })
      }
    } catch (error) {
      this.log(`Failed to send message immediately: ${error}`, 'error')
      this.queueMessage(message)
    }
  }

  private queueMessage(message: FallbackMessage): void {
    // Remove oldest messages if queue is full
    if (this.messageQueue.length >= this.config.messageQueueSize) {
      const removed = this.messageQueue.shift()
      this.log(`Message queue full, removed oldest message: ${removed?.id}`, 'warn')
    }

    this.messageQueue.push(message)
    this.stats.queueSize = this.messageQueue.length
    
    this.log(`Message queued: ${message.id} (queue size: ${this.messageQueue.length})`, 'info')
  }

  private processMessageQueue(): void {
    if (!this.isConnected || !this.websocket || this.websocket.readyState !== WebSocket.OPEN) {
      return
    }

    const messagesToProcess = [...this.messageQueue]
    this.messageQueue = []

    messagesToProcess.forEach(message => {
      this.sendMessageImmediate(message)
    })

    this.stats.queueSize = this.messageQueue.length
    this.log(`Processed ${messagesToProcess.length} queued messages`, 'info')
  }

  private handleServerMessage(data: string): void {
    try {
      const message = this.config.enableCompression 
        ? this.decompressMessage(data)
        : JSON.parse(data)

      this.stats.messagesReceived++

      // Update server relay info if provided
      if (message.type === 'server-info') {
        this.serverRelayInfo = message.data
      }

      // Calculate latency for heartbeat responses
      if (message.type === 'heartbeat-response') {
        const latency = Date.now() - message.timestamp
        this.updateAverageLatency(latency)
      }

      this.log(`Message received via WebSocket fallback: ${message.type}`, 'info')
      
      this.eventManager.emit('websocket-fallback:message:received', {
        message,
        timestamp: Date.now()
      })

      // Forward to appropriate handlers
      this.routeMessage(message)

    } catch (error) {
      this.log(`Failed to handle server message: ${error}`, 'error')
      this.stats.messagesFailed++
    }
  }

  private routeMessage(message: any): void {
    switch (message.type) {
      case 'game-data':
        this.eventManager.emit('websocket-fallback:game-data', message)
        break
      case 'player-action':
        this.eventManager.emit('websocket-fallback:player-action', message)
        break
      case 'chat-message':
        this.eventManager.emit('websocket-fallback:chat-message', message)
        break
      case 'system':
        this.eventManager.emit('websocket-fallback:system', message)
        break
      default:
        this.log(`Unknown message type: ${message.type}`, 'warn')
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
    }

    this.heartbeatTimer = setInterval(() => {
      if (this.isConnected && this.websocket?.readyState === WebSocket.OPEN) {
        this.sendMessage({
          type: 'heartbeat',
          from: 'client',
          to: 'server',
          data: { timestamp: Date.now() },
          priority: 'high'
        })
      }
    }, this.config.heartbeatInterval)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
    }

    this.reconnectAttempts++
    const delay = this.config.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1) // Exponential backoff

    this.log(`Scheduling reconnect attempt ${this.reconnectAttempts} in ${delay}ms`, 'info')

    this.reconnectTimer = setTimeout(() => {
      this.connectToFallbackServer()
    }, delay)
  }

  private updateAverageLatency(newLatency: number): void {
    // Simple moving average
    this.stats.averageLatency = (this.stats.averageLatency + newLatency) / 2
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private compressMessage(message: FallbackMessage): string {
    // Simple compression - in production, use proper compression library
    return JSON.stringify(message)
  }

  private decompressMessage(data: string): any {
    // Simple decompression - in production, use proper compression library
    return JSON.parse(data)
  }

  public getFallbackStats(): ConnectionFallbackStats {
    this.stats.connectionUptime = this.connectionStartTime > 0 
      ? Date.now() - this.connectionStartTime 
      : 0
    
    return { ...this.stats }
  }

  public getServerRelayInfo(): ServerRelayInfo | null {
    return this.serverRelayInfo
  }

  public isFallbackActive(): boolean {
    return this.isFallbackActive
  }

  public isConnected(): boolean {
    return this.isConnected
  }

  public disconnect(): void {
    this.stopHeartbeat()
    
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }

    if (this.websocket) {
      this.websocket.close(1000, 'Client disconnect')
      this.websocket = null
    }

    this.isConnected = false
    this.isFallbackActive = false
    
    this.log('Disconnected from WebSocket fallback server', 'info')
    
    this.eventManager.emit('websocket-fallback:disconnected', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[WebSocketFallbackManager] ${message}`)
    }
  }

  public destroy(): void {
    this.disconnect()
    this.messageQueue = []
    this.stats = this.getDefaultStats()
  }
}

