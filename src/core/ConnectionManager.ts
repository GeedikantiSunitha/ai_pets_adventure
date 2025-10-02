import { EventManager } from './EventManager'

export interface ConnectionConfig {
  serverUrl: string
  reconnectInterval: number
  maxReconnectAttempts: number
  heartbeatInterval: number
  messageTimeout: number
  maxMessageQueueSize: number
  enableCompression: boolean
  enableLogging: boolean
  connectionTimeout: number
  pingTimeout: number
}

export interface ConnectionInfo {
  id: string
  url: string
  status: 'connecting' | 'connected' | 'disconnected' | 'reconnecting' | 'failed'
  connectionTime: number
  lastActivity: number
  reconnectAttempts: number
  messageCount: number
  errorCount: number
  latency: number
  isPrimary: boolean
  priority: number
}

export interface WebSocketMessage {
  id: string
  type: 'game-data' | 'player-action' | 'chat-message' | 'system' | 'heartbeat' | 'ping' | 'pong'
  data: any
  timestamp: number
  priority: 'critical' | 'high' | 'normal' | 'low'
  retryCount: number
  maxRetries: number
  connectionId?: string
}

export interface ConnectionStats {
  totalConnections: number
  activeConnections: number
  failedConnections: number
  messagesSent: number
  messagesReceived: number
  messagesFailed: number
  averageLatency: number
  totalUptime: number
  reconnectCount: number
  lastConnectionTime: number
}

export interface ConnectionPool {
  connections: Map<string, ConnectionInfo>
  primaryConnection: string | null
  backupConnections: string[]
  loadBalancing: boolean
  failoverEnabled: boolean
}

export class ConnectionManager {
  private static instance: ConnectionManager
  private eventManager: EventManager
  private config: ConnectionConfig
  private connectionPool: ConnectionPool
  private connections: Map<string, WebSocket> = new Map()
  private messageQueue: WebSocketMessage[] = []
  private stats: ConnectionStats
  private heartbeatTimer: NodeJS.Timeout | null = null
  private reconnectTimers: Map<string, NodeJS.Timeout> = new Map()
  private messageIdCounter: number = 0
  private isInitialized: boolean = false

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.connectionPool = this.getDefaultConnectionPool()
    this.stats = this.getDefaultStats()
    
    this.initializeConnectionManager()
  }

  public static getInstance(eventManager?: EventManager): ConnectionManager {
    if (!ConnectionManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first ConnectionManager instantiation')
      }
      ConnectionManager.instance = new ConnectionManager(eventManager)
    }
    return ConnectionManager.instance
  }

  private getDefaultConfig(): ConnectionConfig {
    return {
      serverUrl: 'ws://localhost:8080',
      reconnectInterval: 3000,
      maxReconnectAttempts: 5,
      heartbeatInterval: 30000, // 30 seconds
      messageTimeout: 10000, // 10 seconds
      maxMessageQueueSize: 1000,
      enableCompression: true,
      enableLogging: true,
      connectionTimeout: 5000, // 5 seconds
      pingTimeout: 5000 // 5 seconds
    }
  }

  private getDefaultConnectionPool(): ConnectionPool {
    return {
      connections: new Map(),
      primaryConnection: null,
      backupConnections: [],
      loadBalancing: true,
      failoverEnabled: true
    }
  }

  private getDefaultStats(): ConnectionStats {
    return {
      totalConnections: 0,
      activeConnections: 0,
      failedConnections: 0,
      messagesSent: 0,
      messagesReceived: 0,
      messagesFailed: 0,
      averageLatency: 0,
      totalUptime: 0,
      reconnectCount: 0,
      lastConnectionTime: 0
    }
  }

  private async initializeConnectionManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startHeartbeat()
      
      this.log('Connection Manager initialized', 'info')
      
      this.eventManager.emit('connection-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Connection Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('connection-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Network state events
    window.addEventListener('online', () => {
      this.handleNetworkOnline()
    })

    window.addEventListener('offline', () => {
      this.handleNetworkOffline()
    })

    // Page visibility events
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange()
    })
  }

  public async connect(serverUrl?: string): Promise<string> {
    try {
      const url = serverUrl || this.config.serverUrl
      const connectionId = this.generateConnectionId()
      
      this.log(`Connecting to ${url}`, 'info')
      
      const connectionInfo: ConnectionInfo = {
        id: connectionId,
        url,
        status: 'connecting',
        connectionTime: Date.now(),
        lastActivity: Date.now(),
        reconnectAttempts: 0,
        messageCount: 0,
        errorCount: 0,
        latency: 0,
        isPrimary: this.connectionPool.primaryConnection === null,
        priority: 1
      }

      this.connectionPool.connections.set(connectionId, connectionInfo)
      this.stats.totalConnections++

      const websocket = await this.createWebSocketConnection(url, connectionId)
      this.connections.set(connectionId, websocket)

      if (connectionInfo.isPrimary) {
        this.connectionPool.primaryConnection = connectionId
      } else {
        this.connectionPool.backupConnections.push(connectionId)
      }

      this.stats.activeConnections++
      this.stats.lastConnectionTime = Date.now()

      this.log(`Connected to ${url} (${connectionId})`, 'info')
      
      this.eventManager.emit('connection-manager:connected', {
        connectionId,
        url,
        isPrimary: connectionInfo.isPrimary,
        timestamp: Date.now()
      })

      return connectionId
    } catch (error) {
      this.log(`Failed to connect: ${error}`, 'error')
      this.stats.failedConnections++
      throw error
    }
  }

  private async createWebSocketConnection(url: string, connectionId: string): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'))
      }, this.config.connectionTimeout)

      try {
        const websocket = new WebSocket(url)
        
        websocket.onopen = () => {
          clearTimeout(timeout)
          this.handleConnectionOpen(connectionId)
          resolve(websocket)
        }

        websocket.onmessage = (event) => {
          this.handleMessage(connectionId, event.data)
        }

        websocket.onclose = (event) => {
          clearTimeout(timeout)
          this.handleConnectionClose(connectionId, event)
        }

        websocket.onerror = (error) => {
          clearTimeout(timeout)
          this.handleConnectionError(connectionId, error)
          reject(error)
        }

      } catch (error) {
        clearTimeout(timeout)
        reject(error)
      }
    })
  }

  private handleConnectionOpen(connectionId: string): void {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (connectionInfo) {
      connectionInfo.status = 'connected'
      connectionInfo.lastActivity = Date.now()
      
      this.log(`Connection opened: ${connectionId}`, 'info')
      
      this.eventManager.emit('connection-manager:connection-opened', {
        connectionId,
        timestamp: Date.now()
      })

      // Process queued messages
      this.processMessageQueue(connectionId)
    }
  }

  private handleConnectionClose(connectionId: string, event: CloseEvent): void {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (connectionInfo) {
      connectionInfo.status = 'disconnected'
      
      this.log(`Connection closed: ${connectionId} (${event.code} - ${event.reason})`, 'warn')
      
      this.eventManager.emit('connection-manager:connection-closed', {
        connectionId,
        code: event.code,
        reason: event.reason,
        timestamp: Date.now()
      })

      // Remove from connections
      this.connections.delete(connectionId)
      this.stats.activeConnections--

      // Handle reconnection if needed
      if (this.shouldReconnect(connectionInfo)) {
        this.scheduleReconnect(connectionId)
      } else {
        this.handleConnectionFailure(connectionId)
      }
    }
  }

  private handleConnectionError(connectionId: string, error: Event): void {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (connectionInfo) {
      connectionInfo.errorCount++
      connectionInfo.status = 'failed'
      
      this.log(`Connection error: ${connectionId}`, 'error')
      
      this.eventManager.emit('connection-manager:connection-error', {
        connectionId,
        error: error,
        timestamp: Date.now()
      })

      this.stats.messagesFailed++
    }
  }

  private handleMessage(connectionId: string, data: string): void {
    try {
      const message = this.parseMessage(data)
      const connectionInfo = this.connectionPool.connections.get(connectionId)
      
      if (connectionInfo) {
        connectionInfo.lastActivity = Date.now()
        connectionInfo.messageCount++
        
        // Calculate latency for ping/pong messages
        if (message.type === 'pong') {
          const latency = Date.now() - message.timestamp
          connectionInfo.latency = latency
          this.updateAverageLatency(latency)
        }
      }

      this.stats.messagesReceived++
      
      this.log(`Message received from ${connectionId}: ${message.type}`, 'info')
      
      this.eventManager.emit('connection-manager:message-received', {
        connectionId,
        message,
        timestamp: Date.now()
      })

      // Route message to appropriate handler
      this.routeMessage(connectionId, message)

    } catch (error) {
      this.log(`Failed to handle message from ${connectionId}: ${error}`, 'error')
      this.stats.messagesFailed++
    }
  }

  private parseMessage(data: string): WebSocketMessage {
    try {
      return JSON.parse(data)
    } catch (error) {
      throw new Error(`Invalid message format: ${error}`)
    }
  }

  private routeMessage(connectionId: string, message: WebSocketMessage): void {
    switch (message.type) {
      case 'game-data':
        this.eventManager.emit('connection-manager:game-data', {
          connectionId,
          data: message.data,
          timestamp: Date.now()
        })
        break
      case 'player-action':
        this.eventManager.emit('connection-manager:player-action', {
          connectionId,
          action: message.data.action,
          data: message.data.data,
          timestamp: Date.now()
        })
        break
      case 'chat-message':
        this.eventManager.emit('connection-manager:chat-message', {
          connectionId,
          message: message.data.message,
          timestamp: Date.now()
        })
        break
      case 'system':
        this.eventManager.emit('connection-manager:system', {
          connectionId,
          data: message.data,
          timestamp: Date.now()
        })
        break
      case 'heartbeat':
        this.handleHeartbeat(connectionId, message)
        break
      case 'ping':
        this.handlePing(connectionId, message)
        break
      case 'pong':
        this.handlePong(connectionId, message)
        break
      default:
        this.log(`Unknown message type: ${message.type}`, 'warn')
    }
  }

  private handleHeartbeat(connectionId: string, message: WebSocketMessage): void {
    // Respond to heartbeat
    this.sendMessage(connectionId, {
      type: 'heartbeat',
      data: { timestamp: Date.now() },
      priority: 'high'
    })
  }

  private handlePing(connectionId: string, message: WebSocketMessage): void {
    // Respond to ping with pong
    this.sendMessage(connectionId, {
      type: 'pong',
      data: { timestamp: message.timestamp },
      priority: 'high'
    })
  }

  private handlePong(connectionId: string, message: WebSocketMessage): void {
    // Pong received, latency calculated in handleMessage
    this.log(`Pong received from ${connectionId}`, 'info')
  }

  public sendMessage(connectionId: string, message: Omit<WebSocketMessage, 'id' | 'timestamp' | 'retryCount'>): boolean {
    try {
      const websocket = this.connections.get(connectionId)
      if (!websocket || websocket.readyState !== WebSocket.OPEN) {
        // Queue message if connection is not available
        this.queueMessage(connectionId, message)
        return false
      }

      const fullMessage: WebSocketMessage = {
        ...message,
        id: this.generateMessageId(),
        timestamp: Date.now(),
        retryCount: 0,
        connectionId
      }

      const messageData = this.config.enableCompression 
        ? this.compressMessage(fullMessage)
        : JSON.stringify(fullMessage)

      websocket.send(messageData)
      
      const connectionInfo = this.connectionPool.connections.get(connectionId)
      if (connectionInfo) {
        connectionInfo.lastActivity = Date.now()
        connectionInfo.messageCount++
      }

      this.stats.messagesSent++
      
      this.log(`Message sent to ${connectionId}: ${message.type}`, 'info')
      
      this.eventManager.emit('connection-manager:message-sent', {
        connectionId,
        message: fullMessage,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to send message to ${connectionId}: ${error}`, 'error')
      this.stats.messagesFailed++
      return false
    }
  }

  public broadcastMessage(message: Omit<WebSocketMessage, 'id' | 'timestamp' | 'retryCount'>): number {
    let sentCount = 0
    
    for (const [connectionId, connectionInfo] of this.connectionPool.connections) {
      if (connectionInfo.status === 'connected') {
        if (this.sendMessage(connectionId, message)) {
          sentCount++
        }
      }
    }
    
    this.log(`Broadcast message to ${sentCount} connections: ${message.type}`, 'info')
    return sentCount
  }

  private queueMessage(connectionId: string, message: Omit<WebSocketMessage, 'id' | 'timestamp' | 'retryCount'>): void {
    if (this.messageQueue.length >= this.config.maxMessageQueueSize) {
      // Remove oldest message
      const removed = this.messageQueue.shift()
      this.log(`Message queue full, removed oldest message: ${removed?.id}`, 'warn')
    }

    const queuedMessage: WebSocketMessage = {
      ...message,
      id: this.generateMessageId(),
      timestamp: Date.now(),
      retryCount: 0,
      connectionId
    }

    this.messageQueue.push(queuedMessage)
    
    this.log(`Message queued for ${connectionId}: ${message.type}`, 'info')
    
    this.eventManager.emit('connection-manager:message-queued', {
      connectionId,
      message: queuedMessage,
      queueSize: this.messageQueue.length,
      timestamp: Date.now()
    })
  }

  private processMessageQueue(connectionId: string): void {
    const websocket = this.connections.get(connectionId)
    if (!websocket || websocket.readyState !== WebSocket.OPEN) {
      return
    }

    const messagesToProcess = this.messageQueue.filter(msg => msg.connectionId === connectionId)
    
    messagesToProcess.forEach(message => {
      if (this.sendMessage(connectionId, message)) {
        // Remove from queue
        const index = this.messageQueue.findIndex(msg => msg.id === message.id)
        if (index !== -1) {
          this.messageQueue.splice(index, 1)
        }
      }
    })

    this.log(`Processed ${messagesToProcess.length} queued messages for ${connectionId}`, 'info')
  }

  private shouldReconnect(connectionInfo: ConnectionInfo): boolean {
    return connectionInfo.reconnectAttempts < this.config.maxReconnectAttempts
  }

  private scheduleReconnect(connectionId: string): void {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (!connectionInfo) return

    connectionInfo.status = 'reconnecting'
    connectionInfo.reconnectAttempts++
    
    const delay = this.config.reconnectInterval * Math.pow(2, connectionInfo.reconnectAttempts - 1) // Exponential backoff
    
    this.log(`Scheduling reconnect for ${connectionId} in ${delay}ms (attempt ${connectionInfo.reconnectAttempts})`, 'info')
    
    const timer = setTimeout(() => {
      this.reconnect(connectionId)
    }, delay)
    
    this.reconnectTimers.set(connectionId, timer)
    this.stats.reconnectCount++
  }

  private async reconnect(connectionId: string): Promise<void> {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (!connectionInfo) return

    try {
      this.log(`Reconnecting to ${connectionInfo.url}`, 'info')
      
      const websocket = await this.createWebSocketConnection(connectionInfo.url, connectionId)
      this.connections.set(connectionId, websocket)
      
      connectionInfo.status = 'connected'
      connectionInfo.lastActivity = Date.now()
      
      this.stats.activeConnections++
      
      this.log(`Reconnected to ${connectionInfo.url}`, 'info')
      
      this.eventManager.emit('connection-manager:reconnected', {
        connectionId,
        url: connectionInfo.url,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Reconnection failed for ${connectionId}: ${error}`, 'error')
      
      if (this.shouldReconnect(connectionInfo)) {
        this.scheduleReconnect(connectionId)
      } else {
        this.handleConnectionFailure(connectionId)
      }
    }
  }

  private handleConnectionFailure(connectionId: string): void {
    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (connectionInfo) {
      connectionInfo.status = 'failed'
      
      this.log(`Connection failed permanently: ${connectionId}`, 'error')
      
      this.eventManager.emit('connection-manager:connection-failed', {
        connectionId,
        url: connectionInfo.url,
        timestamp: Date.now()
      })

      // Remove from pool
      this.connectionPool.connections.delete(connectionId)
      
      if (this.connectionPool.primaryConnection === connectionId) {
        this.connectionPool.primaryConnection = null
        this.promoteBackupConnection()
      } else {
        const index = this.connectionPool.backupConnections.indexOf(connectionId)
        if (index !== -1) {
          this.connectionPool.backupConnections.splice(index, 1)
        }
      }
    }
  }

  private promoteBackupConnection(): void {
    if (this.connectionPool.backupConnections.length > 0) {
      const newPrimary = this.connectionPool.backupConnections.shift()!
      this.connectionPool.primaryConnection = newPrimary
      
      const connectionInfo = this.connectionPool.connections.get(newPrimary)
      if (connectionInfo) {
        connectionInfo.isPrimary = true
        connectionInfo.priority = 1
      }
      
      this.log(`Promoted backup connection to primary: ${newPrimary}`, 'info')
      
      this.eventManager.emit('connection-manager:primary-promoted', {
        connectionId: newPrimary,
        timestamp: Date.now()
      })
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
    }

    this.heartbeatTimer = setInterval(() => {
      this.sendHeartbeat()
    }, this.config.heartbeatInterval)
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
      this.heartbeatTimer = null
    }
  }

  private sendHeartbeat(): void {
    for (const [connectionId, connectionInfo] of this.connectionPool.connections) {
      if (connectionInfo.status === 'connected') {
        this.sendMessage(connectionId, {
          type: 'heartbeat',
          data: { timestamp: Date.now() },
          priority: 'high'
        })
      }
    }
  }

  private handleNetworkOnline(): void {
    this.log('Network came online', 'info')
    
    // Attempt to reconnect failed connections
    for (const [connectionId, connectionInfo] of this.connectionPool.connections) {
      if (connectionInfo.status === 'failed' || connectionInfo.status === 'disconnected') {
        this.scheduleReconnect(connectionId)
      }
    }
  }

  private handleNetworkOffline(): void {
    this.log('Network went offline', 'warn')
    
    // Mark all connections as disconnected
    for (const [connectionId, connectionInfo] of this.connectionPool.connections) {
      if (connectionInfo.status === 'connected') {
        connectionInfo.status = 'disconnected'
      }
    }
  }

  private handleVisibilityChange(): void {
    if (!document.hidden) {
      this.log('Page became visible, checking connections', 'info')
      
      // Send ping to all connections to check status
      for (const [connectionId, connectionInfo] of this.connectionPool.connections) {
        if (connectionInfo.status === 'connected') {
          this.sendMessage(connectionId, {
            type: 'ping',
            data: { timestamp: Date.now() },
            priority: 'high'
          })
        }
      }
    }
  }

  private updateAverageLatency(newLatency: number): void {
    this.stats.averageLatency = (this.stats.averageLatency + newLatency) / 2
  }

  private generateConnectionId(): string {
    return `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private compressMessage(message: WebSocketMessage): string {
    // Simple compression - in production, use proper compression library
    return JSON.stringify(message)
  }

  public disconnect(connectionId?: string): void {
    if (connectionId) {
      this.disconnectConnection(connectionId)
    } else {
      // Disconnect all connections
      for (const [id] of this.connectionPool.connections) {
        this.disconnectConnection(id)
      }
    }
  }

  private disconnectConnection(connectionId: string): void {
    const websocket = this.connections.get(connectionId)
    if (websocket) {
      websocket.close(1000, 'Client disconnect')
      this.connections.delete(connectionId)
    }

    const connectionInfo = this.connectionPool.connections.get(connectionId)
    if (connectionInfo) {
      connectionInfo.status = 'disconnected'
    }

    // Clear reconnect timer
    const timer = this.reconnectTimers.get(connectionId)
    if (timer) {
      clearTimeout(timer)
      this.reconnectTimers.delete(connectionId)
    }

    this.stats.activeConnections--
    
    this.log(`Disconnected: ${connectionId}`, 'info')
    
    this.eventManager.emit('connection-manager:disconnected', {
      connectionId,
      timestamp: Date.now()
    })
  }

  public getConnectionInfo(connectionId: string): ConnectionInfo | undefined {
    return this.connectionPool.connections.get(connectionId)
  }

  public getAllConnections(): ConnectionInfo[] {
    return Array.from(this.connectionPool.connections.values())
  }

  public getActiveConnections(): ConnectionInfo[] {
    return Array.from(this.connectionPool.connections.values())
      .filter(conn => conn.status === 'connected')
  }

  public getPrimaryConnection(): ConnectionInfo | undefined {
    if (this.connectionPool.primaryConnection) {
      return this.connectionPool.connections.get(this.connectionPool.primaryConnection)
    }
    return undefined
  }

  public getStats(): ConnectionStats {
    return { ...this.stats }
  }

  public getMessageQueueSize(): number {
    return this.messageQueue.length
  }

  public updateConfig(newConfig: Partial<ConnectionConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart heartbeat if interval changed
    if (newConfig.heartbeatInterval) {
      this.startHeartbeat()
    }
    
    this.log('Connection configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[ConnectionManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopHeartbeat()
    this.disconnect()
    
    // Clear all timers
    for (const timer of this.reconnectTimers.values()) {
      clearTimeout(timer)
    }
    this.reconnectTimers.clear()
    
    this.messageQueue = []
    this.connectionPool = this.getDefaultConnectionPool()
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Connection Manager destroyed', 'info')
  }
}
