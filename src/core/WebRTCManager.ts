import { EventManager } from '../core/EventManager'

export interface WebRTCConfig {
  iceServers: RTCIceServer[]
  connectionTimeout: number
  maxRetries: number
  heartbeatInterval: number
  dataChannelConfig: RTCDataChannelInit
  enableLogging: boolean
}

export interface PeerConnection {
  id: string
  connection: RTCPeerConnection
  dataChannel: RTCDataChannel | null
  state: 'connecting' | 'connected' | 'disconnected' | 'failed'
  latency: number
  lastHeartbeat: number
  retryCount: number
  metadata: PeerMetadata
}

export interface PeerMetadata {
  playerId: string
  playerName: string
  gameVersion: string
  capabilities: string[]
  lastSeen: number
}

export interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'heartbeat' | 'game-data' | 'connection-request'
  from: string
  to: string
  data: any
  timestamp: number
  sequence: number
}

export interface ConnectionStats {
  totalConnections: number
  activeConnections: number
  averageLatency: number
  packetsSent: number
  packetsReceived: number
  bytesSent: number
  bytesReceived: number
  connectionErrors: number
}

export class WebRTCManager {
  private static instance: WebRTCManager
  private eventManager: EventManager
  private config: WebRTCConfig
  private connections: Map<string, PeerConnection> = new Map()
  private signalingServer: WebSocket | null = null
  private localPeerId: string
  private connectionStats: ConnectionStats
  private heartbeatTimer: NodeJS.Timeout | null = null
  private isInitialized: boolean = false

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.localPeerId = this.generatePeerId()
    this.config = this.getDefaultConfig()
    this.connectionStats = this.getDefaultStats()
    
    this.initializeWebRTC()
  }

  public static getInstance(eventManager?: EventManager): WebRTCManager {
    if (!WebRTCManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first WebRTCManager instantiation')
      }
      WebRTCManager.instance = new WebRTCManager(eventManager)
    }
    return WebRTCManager.instance
  }

  private getDefaultConfig(): WebRTCConfig {
    return {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ],
      connectionTimeout: 10000, // 10 seconds
      maxRetries: 3,
      heartbeatInterval: 1000, // 1 second
      dataChannelConfig: {
        ordered: true,
        maxRetransmits: 3,
        maxPacketLifeTime: 1000
      },
      enableLogging: true
    }
  }

  private getDefaultStats(): ConnectionStats {
    return {
      totalConnections: 0,
      activeConnections: 0,
      averageLatency: 0,
      packetsSent: 0,
      packetsReceived: 0,
      bytesSent: 0,
      bytesReceived: 0,
      connectionErrors: 0
    }
  }

  private generatePeerId(): string {
    return 'peer_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now()
  }

  private initializeWebRTC(): void {
    try {
      // Check WebRTC support
      if (!window.RTCPeerConnection) {
        throw new Error('WebRTC not supported in this browser')
      }

      this.log('WebRTC Manager initialized', 'info')
      this.isInitialized = true

      // Emit initialization event
      this.eventManager.emit('webrtc:initialized', {
        peerId: this.localPeerId,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`WebRTC initialization failed: ${error}`, 'error')
      this.eventManager.emit('webrtc:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  public async connectToSignalingServer(serverUrl: string): Promise<boolean> {
    try {
      this.signalingServer = new WebSocket(serverUrl)
      
      this.signalingServer.onopen = () => {
        this.log('Connected to signaling server', 'info')
        this.eventManager.emit('webrtc:signaling:connected', {
          serverUrl,
          timestamp: Date.now()
        })
        
        // Send peer registration
        this.sendSignalingMessage({
          type: 'connection-request',
          from: this.localPeerId,
          to: 'server',
          data: {
            playerId: this.localPeerId,
            capabilities: ['game-data', 'voice', 'video'],
            gameVersion: '1.0.0'
          },
          timestamp: Date.now(),
          sequence: 0
        })
      }

      this.signalingServer.onmessage = (event) => {
        try {
          const message: SignalingMessage = JSON.parse(event.data)
          this.handleSignalingMessage(message)
        } catch (error) {
          this.log(`Failed to parse signaling message: ${error}`, 'error')
        }
      }

      this.signalingServer.onclose = () => {
        this.log('Disconnected from signaling server', 'warn')
        this.eventManager.emit('webrtc:signaling:disconnected', {
          timestamp: Date.now()
        })
      }

      this.signalingServer.onerror = (error) => {
        this.log(`Signaling server error: ${error}`, 'error')
        this.eventManager.emit('webrtc:signaling:error', {
          error,
          timestamp: Date.now()
        })
      }

      return true
    } catch (error) {
      this.log(`Failed to connect to signaling server: ${error}`, 'error')
      return false
    }
  }

  public async createPeerConnection(peerId: string, metadata: Partial<PeerMetadata> = {}): Promise<boolean> {
    try {
      if (this.connections.has(peerId)) {
        this.log(`Peer connection already exists: ${peerId}`, 'warn')
        return false
      }

      const connection = new RTCPeerConnection({
        iceServers: this.config.iceServers,
        iceCandidatePoolSize: 10
      })

      // Create data channel for low-latency game data
      const dataChannel = connection.createDataChannel('game-data', this.config.dataChannelConfig)
      
      const peerConnection: PeerConnection = {
        id: peerId,
        connection,
        dataChannel,
        state: 'connecting',
        latency: 0,
        lastHeartbeat: Date.now(),
        retryCount: 0,
        metadata: {
          playerId: peerId,
          playerName: metadata.playerName || 'Unknown Player',
          gameVersion: metadata.gameVersion || '1.0.0',
          capabilities: metadata.capabilities || [],
          lastSeen: Date.now()
        }
      }

      this.setupConnectionEventHandlers(peerConnection)
      this.connections.set(peerId, peerConnection)

      this.log(`Created peer connection: ${peerId}`, 'info')
      this.eventManager.emit('webrtc:peer:created', {
        peerId,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to create peer connection: ${error}`, 'error')
      this.connectionStats.connectionErrors++
      return false
    }
  }

  private setupConnectionEventHandlers(peerConnection: PeerConnection): void {
    const { connection, dataChannel, id } = peerConnection

    // ICE candidate events
    connection.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignalingMessage({
          type: 'ice-candidate',
          from: this.localPeerId,
          to: id,
          data: event.candidate,
          timestamp: Date.now(),
          sequence: 0
        })
      }
    }

    // Connection state changes
    connection.onconnectionstatechange = () => {
      const newState = connection.connectionState as PeerConnection['state']
      peerConnection.state = newState
      
      this.log(`Peer ${id} connection state: ${newState}`, 'info')
      
      this.eventManager.emit('webrtc:peer:state-changed', {
        peerId: id,
        state: newState,
        timestamp: Date.now()
      })

      if (newState === 'connected') {
        this.connectionStats.activeConnections++
        this.startHeartbeat(peerConnection)
      } else if (newState === 'disconnected' || newState === 'failed') {
        this.connectionStats.activeConnections--
        this.stopHeartbeat(peerConnection)
      }
    }

    // Data channel events
    if (dataChannel) {
      dataChannel.onopen = () => {
        this.log(`Data channel opened for peer: ${id}`, 'info')
        this.eventManager.emit('webrtc:data-channel:opened', {
          peerId: id,
          timestamp: Date.now()
        })
      }

      dataChannel.onmessage = (event) => {
        this.handleDataChannelMessage(id, event.data)
      }

      dataChannel.onclose = () => {
        this.log(`Data channel closed for peer: ${id}`, 'warn')
        this.eventManager.emit('webrtc:data-channel:closed', {
          peerId: id,
          timestamp: Date.now()
        })
      }

      dataChannel.onerror = (error) => {
        this.log(`Data channel error for peer ${id}: ${error}`, 'error')
        this.eventManager.emit('webrtc:data-channel:error', {
          peerId: id,
          error,
          timestamp: Date.now()
        })
      }
    }
  }

  public async sendGameData(peerId: string, data: any): Promise<boolean> {
    try {
      const peerConnection = this.connections.get(peerId)
      if (!peerConnection || !peerConnection.dataChannel || peerConnection.dataChannel.readyState !== 'open') {
        this.log(`Cannot send data to peer ${peerId}: connection not ready`, 'warn')
        return false
      }

      const message = {
        type: 'game-data',
        data,
        timestamp: Date.now(),
        sequence: this.connectionStats.packetsSent++
      }

      peerConnection.dataChannel.send(JSON.stringify(message))
      this.connectionStats.bytesSent += JSON.stringify(message).length

      this.eventManager.emit('webrtc:data:sent', {
        peerId,
        dataSize: JSON.stringify(message).length,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to send data to peer ${peerId}: ${error}`, 'error')
      return false
    }
  }

  private handleDataChannelMessage(peerId: string, data: string): void {
    try {
      const message = JSON.parse(data)
      
      this.connectionStats.packetsReceived++
      this.connectionStats.bytesReceived += data.length

      // Update latency if this is a heartbeat response
      if (message.type === 'heartbeat-response') {
        const latency = Date.now() - message.timestamp
        const peerConnection = this.connections.get(peerId)
        if (peerConnection) {
          peerConnection.latency = latency
          this.updateAverageLatency()
        }
      }

      this.eventManager.emit('webrtc:data:received', {
        peerId,
        message,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Failed to parse data channel message from ${peerId}: ${error}`, 'error')
    }
  }

  private startHeartbeat(peerConnection: PeerConnection): void {
    const heartbeat = () => {
      if (peerConnection.state === 'connected' && peerConnection.dataChannel?.readyState === 'open') {
        this.sendGameData(peerConnection.id, {
          type: 'heartbeat',
          timestamp: Date.now()
        })
        peerConnection.lastHeartbeat = Date.now()
      }
    }

    peerConnection.metadata.lastSeen = Date.now()
    setInterval(heartbeat, this.config.heartbeatInterval)
  }

  private stopHeartbeat(peerConnection: PeerConnection): void {
    // Heartbeat cleanup handled by connection state change
  }

  private updateAverageLatency(): void {
    const activeConnections = Array.from(this.connections.values())
      .filter(conn => conn.state === 'connected')
    
    if (activeConnections.length > 0) {
      const totalLatency = activeConnections.reduce((sum, conn) => sum + conn.latency, 0)
      this.connectionStats.averageLatency = totalLatency / activeConnections.length
    }
  }

  private handleSignalingMessage(message: SignalingMessage): void {
    switch (message.type) {
      case 'offer':
        this.handleOffer(message)
        break
      case 'answer':
        this.handleAnswer(message)
        break
      case 'ice-candidate':
        this.handleIceCandidate(message)
        break
      case 'connection-request':
        this.handleConnectionRequest(message)
        break
      default:
        this.log(`Unknown signaling message type: ${message.type}`, 'warn')
    }
  }

  private async handleOffer(message: SignalingMessage): Promise<void> {
    try {
      const peerConnection = this.connections.get(message.from)
      if (!peerConnection) {
        await this.createPeerConnection(message.from)
      }

      const connection = this.connections.get(message.from)?.connection
      if (connection) {
        await connection.setRemoteDescription(new RTCSessionDescription(message.data))
        const answer = await connection.createAnswer()
        await connection.setLocalDescription(answer)

        this.sendSignalingMessage({
          type: 'answer',
          from: this.localPeerId,
          to: message.from,
          data: answer,
          timestamp: Date.now(),
          sequence: 0
        })
      }
    } catch (error) {
      this.log(`Failed to handle offer: ${error}`, 'error')
    }
  }

  private async handleAnswer(message: SignalingMessage): Promise<void> {
    try {
      const peerConnection = this.connections.get(message.from)
      if (peerConnection) {
        await peerConnection.connection.setRemoteDescription(new RTCSessionDescription(message.data))
      }
    } catch (error) {
      this.log(`Failed to handle answer: ${error}`, 'error')
    }
  }

  private async handleIceCandidate(message: SignalingMessage): Promise<void> {
    try {
      const peerConnection = this.connections.get(message.from)
      if (peerConnection) {
        await peerConnection.connection.addIceCandidate(new RTCIceCandidate(message.data))
      }
    } catch (error) {
      this.log(`Failed to handle ICE candidate: ${error}`, 'error')
    }
  }

  private handleConnectionRequest(message: SignalingMessage): void {
    this.eventManager.emit('webrtc:peer:connection-request', {
      peerId: message.from,
      metadata: message.data,
      timestamp: Date.now()
    })
  }

  private sendSignalingMessage(message: SignalingMessage): void {
    if (this.signalingServer && this.signalingServer.readyState === WebSocket.OPEN) {
      this.signalingServer.send(JSON.stringify(message))
    } else {
      this.log('Signaling server not connected', 'warn')
    }
  }

  public getConnectionStats(): ConnectionStats {
    return { ...this.connectionStats }
  }

  public getActiveConnections(): PeerConnection[] {
    return Array.from(this.connections.values())
      .filter(conn => conn.state === 'connected')
  }

  public disconnectPeer(peerId: string): void {
    const peerConnection = this.connections.get(peerId)
    if (peerConnection) {
      peerConnection.connection.close()
      this.connections.delete(peerId)
      this.log(`Disconnected peer: ${peerId}`, 'info')
    }
  }

  public disconnectAll(): void {
    this.connections.forEach((peerConnection) => {
      peerConnection.connection.close()
    })
    this.connections.clear()
    this.log('Disconnected all peers', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[WebRTCManager] ${message}`)
    }
  }

  public destroy(): void {
    this.disconnectAll()
    if (this.signalingServer) {
      this.signalingServer.close()
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer)
    }
    this.isInitialized = false
  }
}

