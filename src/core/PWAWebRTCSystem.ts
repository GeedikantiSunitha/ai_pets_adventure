import { EventManager } from '../core/EventManager'
import { WebRTCManager, PeerConnection, ConnectionStats } from './WebRTCManager'
import { WebSocketFallbackManager, FallbackMessage } from './WebSocketFallbackManager'
import { OfflineQueueManager, OfflineAction } from './OfflineQueueManager'
import { BackgroundSyncManager } from './BackgroundSyncManager'
import { ProgressiveEnhancementManager } from './ProgressiveEnhancementManager'
import { ConnectionManager } from './ConnectionManager'
import { RoomManager, QuestInstance, PlayerRoomInfo, RoomState, RoomStats } from './RoomManager'
import { PositionSyncManager, PlayerPositionData, PetPositionData, PositionSyncConfig } from './PositionSyncManager'
import { ChatManager, ChatMessage, ChatConfig } from './ChatManager'
import { MatchmakingManager, PlayerSkillProfile, MatchmakingPreferences, MatchResult } from './MatchmakingManager'
import { StateSyncManager, PlayerAction, PetBehavior, GameState, PlayerState, PetState } from './StateSyncManager'
import { LatencyCompensationManager, LatencyMeasurement, PredictionState, LagCompensationData } from './LatencyCompensationManager'
import { AntiCheatManager, PlayerMovement, PlayerAction, CheatDetection, PlayerProfile } from './AntiCheatManager'
import { ConnectionQualityManager, ConnectionQuality, FallbackMode } from './ConnectionQualityManager'
import { AdaptiveSyncManager } from './AdaptiveSyncManager'
import { FallbackModeManager, ModeTransition } from './FallbackModeManager'
import { DeviceManager, DeviceInfo, DeviceSyncData } from './DeviceManager'
import { ProgressSyncManager, GameProgress, SyncConflict } from './ProgressSyncManager'
import { CloudStorageManager, CloudBackup } from './CloudStorageManager'
import { ConflictResolutionManager, ConflictAnalysis } from './ConflictResolutionManager'

export interface SignalingServerConfig {
  url: string
  reconnectInterval: number
  maxReconnectAttempts: number
  heartbeatInterval: number
}

export interface GameSessionConfig {
  maxPlayers: number
  sessionId: string
  gameMode: 'cooperative' | 'competitive' | 'exploration'
  enableVoice: boolean
  enableVideo: boolean
  enableScreenShare: boolean
}

export interface PlayerData {
  id: string
  name: string
  position: { x: number; y: number; z: number }
  rotation: { x: number; y: number; z: number }
  health: number
  energy: number
  petId?: string
  lastUpdate: number
}

export interface GameStateSync {
  sessionId: string
  players: Map<string, PlayerData>
  worldState: any
  timestamp: number
  sequence: number
}

export class PWAWebRTCSystem {
  private static instance: PWAWebRTCSystem
  private eventManager: EventManager
  private webRTCManager: WebRTCManager
  private fallbackManager: WebSocketFallbackManager
  private offlineQueueManager: OfflineQueueManager
  private backgroundSyncManager: BackgroundSyncManager
  private progressiveEnhancementManager: ProgressiveEnhancementManager
  private connectionManager: ConnectionManager
  private roomManager: RoomManager
  private positionSyncManager: PositionSyncManager
  private chatManager: ChatManager
  private matchmakingManager: MatchmakingManager
  private stateSyncManager: StateSyncManager
  private latencyCompensationManager: LatencyCompensationManager
  private antiCheatManager: AntiCheatManager
  private connectionQualityManager: ConnectionQualityManager
  private adaptiveSyncManager: AdaptiveSyncManager
  private fallbackModeManager: FallbackModeManager
  private deviceManager: DeviceManager
  private progressSyncManager: ProgressSyncManager
  private cloudStorageManager: CloudStorageManager
  private conflictResolutionManager: ConflictResolutionManager
  private signalingConfig: SignalingServerConfig
  private gameSessionConfig: GameSessionConfig
  private localPlayerData: PlayerData
  private gameStateSync: GameStateSync
  private isInitialized: boolean = false
  
  // Logging tracking
  private lastLoggedPlayerCount: number = 0
  private lastLoggedPetCount: number = 0
  private isConnected: boolean = false
  private syncInterval: NodeJS.Timeout | null = null
  private lastSyncTime: number = 0
  private fallbackMode: boolean = false
  private connectionHealthCheck: NodeJS.Timeout | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.webRTCManager = WebRTCManager.getInstance(eventManager)
    this.fallbackManager = WebSocketFallbackManager.getInstance(eventManager)
    this.offlineQueueManager = OfflineQueueManager.getInstance(eventManager)
    this.backgroundSyncManager = BackgroundSyncManager.getInstance(eventManager, this.offlineQueueManager)
    this.progressiveEnhancementManager = ProgressiveEnhancementManager.getInstance(eventManager)
    this.connectionManager = ConnectionManager.getInstance(eventManager)
    this.roomManager = RoomManager.getInstance(eventManager)
    this.positionSyncManager = PositionSyncManager.getInstance(eventManager)
    this.chatManager = ChatManager.getInstance(eventManager)
    this.matchmakingManager = MatchmakingManager.getInstance(eventManager)
    this.stateSyncManager = StateSyncManager.getInstance(eventManager)
    this.latencyCompensationManager = LatencyCompensationManager.getInstance(eventManager)
    this.antiCheatManager = AntiCheatManager.getInstance(eventManager)
    this.connectionQualityManager = ConnectionQualityManager.getInstance(eventManager)
    this.adaptiveSyncManager = AdaptiveSyncManager.getInstance(eventManager, this.connectionQualityManager)
    this.fallbackModeManager = FallbackModeManager.getInstance(eventManager, this.connectionQualityManager, this.adaptiveSyncManager)
    this.deviceManager = DeviceManager.getInstance(eventManager)
    this.progressSyncManager = ProgressSyncManager.getInstance(eventManager, this.deviceManager)
    this.cloudStorageManager = CloudStorageManager.getInstance(eventManager, this.deviceManager, this.progressSyncManager)
    this.conflictResolutionManager = ConflictResolutionManager.getInstance(eventManager, this.deviceManager, this.progressSyncManager)
    this.signalingConfig = this.getDefaultSignalingConfig()
    this.gameSessionConfig = this.getDefaultGameSessionConfig()
    this.localPlayerData = this.getDefaultPlayerData()
    this.gameStateSync = this.getDefaultGameStateSync()
    
    this.initializeSystem()
  }

  public static getInstance(eventManager?: EventManager): PWAWebRTCSystem {
    if (!PWAWebRTCSystem.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first PWAWebRTCSystem instantiation')
      }
      PWAWebRTCSystem.instance = new PWAWebRTCSystem(eventManager)
    }
    return PWAWebRTCSystem.instance
  }

  private getDefaultSignalingConfig(): SignalingServerConfig {
    return {
      url: 'ws://localhost:8080/signaling',
      reconnectInterval: 5000,
      maxReconnectAttempts: 5,
      heartbeatInterval: 1000
    }
  }

  private getDefaultGameSessionConfig(): GameSessionConfig {
    return {
      maxPlayers: 8,
      sessionId: this.generateSessionId(),
      gameMode: 'cooperative',
      enableVoice: true,
      enableVideo: false,
      enableScreenShare: false
    }
  }

  private getDefaultPlayerData(): PlayerData {
    return {
      id: this.webRTCManager['localPeerId'],
      name: 'Player',
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      health: 100,
      energy: 100,
      lastUpdate: Date.now()
    }
  }

  private getDefaultGameStateSync(): GameStateSync {
    return {
      sessionId: this.gameSessionConfig.sessionId,
      players: new Map(),
      worldState: {},
      timestamp: Date.now(),
      sequence: 0
    }
  }

  private generateSessionId(): string {
    return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now()
  }

  private initializeSystem(): void {
    try {
      this.setupEventHandlers()
      this.log('PWA WebRTC System initialized', 'info')
      this.isInitialized = true

      this.eventManager.emit('pwa-webrtc:initialized', {
        sessionId: this.gameSessionConfig.sessionId,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`PWA WebRTC System initialization failed: ${error}`, 'error')
      this.eventManager.emit('pwa-webrtc:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventHandlers(): void {
    // WebRTC Manager events
    this.eventManager.on('webrtc:peer:state-changed', (data) => {
      this.handlePeerStateChange(data)
    })

    this.eventManager.on('webrtc:data:received', (data) => {
      this.handleGameDataReceived(data)
    })

    this.eventManager.on('webrtc:peer:connection-request', (data) => {
      this.handleConnectionRequest(data)
    })

    // WebSocket Fallback events
    this.eventManager.on('websocket-fallback:message:received', (data) => {
      this.handleFallbackMessageReceived(data)
    })

    this.eventManager.on('websocket-fallback:activated', () => {
      this.handleFallbackActivated()
    })

    this.eventManager.on('websocket-fallback:deactivated', () => {
      this.handleFallbackDeactivated()
    })

    // Offline Queue events
    this.eventManager.on('offline-queue:action:sync', (data) => {
      this.handleOfflineActionSync(data)
    })

    this.eventManager.on('offline-queue:online', (data) => {
      this.handleOfflineQueueOnline(data)
    })

    this.eventManager.on('offline-queue:offline', () => {
      this.handleOfflineQueueOffline()
    })

    // Game engine events
    this.eventManager.on('game:player:position-changed', (data) => {
      this.updateLocalPlayerPosition(data)
    })

    this.eventManager.on('game:player:health-changed', (data) => {
      this.updateLocalPlayerHealth(data)
    })

    this.eventManager.on('game:player:energy-changed', (data) => {
      this.updateLocalPlayerEnergy(data)
    })

    // Room Manager events
    this.eventManager.on('room-manager:room-created', (data) => {
      this.handleRoomCreated(data)
    })

    this.eventManager.on('room-manager:player-joined', (data) => {
      this.handlePlayerJoinedRoom(data)
    })

    this.eventManager.on('room-manager:player-left', (data) => {
      this.handlePlayerLeftRoom(data)
    })

    this.eventManager.on('room-manager:room-started', (data) => {
      this.handleRoomStarted(data)
    })

    this.eventManager.on('room-manager:room-completed', (data) => {
      this.handleRoomCompleted(data)
    })

    this.eventManager.on('room-manager:state-updated', (data) => {
      this.handleRoomStateUpdated(data)
    })

    // Position Sync events
    this.eventManager.on('position-sync:positions-synced', (data) => {
      this.handlePositionsSynced(data)
    })

    this.eventManager.on('position-sync:positions-received', (data) => {
      this.handlePositionsReceived(data)
    })

    this.eventManager.on('position-sync:player-position-updated', (data) => {
      this.handlePlayerPositionUpdated(data)
    })

    this.eventManager.on('position-sync:pet-position-updated', (data) => {
      this.handlePetPositionUpdated(data)
    })

    this.eventManager.on('position-sync:position-corrected', (data) => {
      this.handlePositionCorrected(data)
    })

    // Chat Manager events
    this.eventManager.on('chat-manager:message-sent', (data) => {
      this.handleChatMessageSent(data)
    })

    this.eventManager.on('chat-manager:message-received', (data) => {
      this.handleChatMessageReceived(data)
    })

    this.eventManager.on('chat-manager:channel-created', (data) => {
      this.handleChatChannelCreated(data)
    })

    this.eventManager.on('chat-manager:reaction-added', (data) => {
      this.handleChatReactionAdded(data)
    })

    // Matchmaking Manager events
    this.eventManager.on('matchmaking-manager:profile-created', (data) => {
      this.handleMatchmakingProfileCreated(data)
    })

    this.eventManager.on('matchmaking-manager:player-queued', (data) => {
      this.handleMatchmakingPlayerQueued(data)
    })

    this.eventManager.on('matchmaking-manager:match-created', (data) => {
      this.handleMatchmakingMatchCreated(data)
    })

    this.eventManager.on('matchmaking-manager:performance-updated', (data) => {
      this.handleMatchmakingPerformanceUpdated(data)
    })

    // State Sync Manager events
    this.eventManager.on('state-sync-manager:game-state-created', (data) => {
      this.handleStateSyncGameStateCreated(data)
    })

    this.eventManager.on('state-sync-manager:player-action-added', (data) => {
      this.handleStateSyncPlayerActionAdded(data)
    })

    this.eventManager.on('state-sync-manager:pet-behavior-added', (data) => {
      this.handleStateSyncPetBehaviorAdded(data)
    })

    this.eventManager.on('state-sync-manager:state-synchronized', (data) => {
      this.handleStateSyncStateSynchronized(data)
    })

    this.eventManager.on('state-sync-manager:conflict-resolved', (data) => {
      this.handleStateSyncConflictResolved(data)
    })

    // Latency Compensation Manager events
    this.eventManager.on('latency-compensation-manager:latency-measured', (data) => {
      this.handleLatencyCompensationLatencyMeasured(data)
    })

    this.eventManager.on('latency-compensation-manager:prediction-generated', (data) => {
      this.handleLatencyCompensationPredictionGenerated(data)
    })

    this.eventManager.on('latency-compensation-manager:lag-compensation-applied', (data) => {
      this.handleLatencyCompensationLagCompensationApplied(data)
    })

    this.eventManager.on('latency-compensation-manager:rollback-applied', (data) => {
      this.handleLatencyCompensationRollbackApplied(data)
    })

    this.eventManager.on('latency-compensation-manager:quality-updated', (data) => {
      this.handleLatencyCompensationQualityUpdated(data)
    })

    // Anti-Cheat Manager events
    this.eventManager.on('anti-cheat-manager:movement-validated', (data) => {
      this.handleAntiCheatMovementValidated(data)
    })

    this.eventManager.on('anti-cheat-manager:action-validated', (data) => {
      this.handleAntiCheatActionValidated(data)
    })

    this.eventManager.on('anti-cheat-manager:cheat-detected', (data) => {
      this.handleAntiCheatCheatDetected(data)
    })

    this.eventManager.on('anti-cheat-manager:player-kicked', (data) => {
      this.handleAntiCheatPlayerKicked(data)
    })

    this.eventManager.on('anti-cheat-manager:player-banned', (data) => {
      this.handleAntiCheatPlayerBanned(data)
    })

    // Connection Quality Event Handlers
    this.eventManager.on('connection-quality:measured', (data) => {
      this.handleConnectionQualityMeasured(data)
    })

    this.eventManager.on('connection-quality:fallback-mode-changed', (data) => {
      this.handleFallbackModeChanged(data)
    })

    this.eventManager.on('connection-quality:connection-lost', () => {
      this.handleConnectionLost()
    })

    this.eventManager.on('connection-quality:connection-restored', () => {
      this.handleConnectionRestored()
    })

    // Adaptive Sync Event Handlers
    this.eventManager.on('adaptive-sync:rate-adjusted', (data) => {
      this.handleSyncRateAdjusted(data)
    })

    this.eventManager.on('adaptive-sync:emergency-mode-activated', () => {
      this.handleEmergencyModeActivated()
    })

    this.eventManager.on('adaptive-sync:emergency-mode-deactivated', () => {
      this.handleEmergencyModeDeactivated()
    })

    // Fallback Mode Event Handlers
    this.eventManager.on('fallback-mode:transition', (data) => {
      this.handleFallbackModeTransition(data)
    })

    this.eventManager.on('fallback-mode:offline-activated', () => {
      this.handleOfflineModeActivated()
    })

    this.eventManager.on('fallback-mode:critical-activated', () => {
      this.handleCriticalModeActivated()
    })

    this.eventManager.on('fallback-mode:normal-activated', () => {
      this.handleNormalModeActivated()
    })

    // Cross-Device Sync Event Handlers
    this.eventManager.on('device-manager:device-registered', (data) => {
      this.handleDeviceRegistered(data.device)
    })

    this.eventManager.on('device-manager:device-active', (data) => {
      this.handleDeviceActive(data.device)
    })

    this.eventManager.on('device-manager:device-synced', (data) => {
      this.handleDeviceSynced(data.device)
    })

    this.eventManager.on('progress-sync:progress-updated', (data) => {
      this.handleProgressUpdated(data.progress)
    })

    this.eventManager.on('progress-sync:conflicts-detected', (data) => {
      this.handleConflictsDetected(data.conflicts, data.device)
    })

    this.eventManager.on('cloud-storage:backup-created', (data) => {
      this.handleBackupCreated(data.backup)
    })

    this.eventManager.on('conflict-resolution:conflict-resolved', (data) => {
      this.handleConflictResolved(data.conflict, data.resolution)
    })
  }

  public async connectToGameSession(sessionId?: string): Promise<boolean> {
    try {
      if (sessionId) {
        this.gameSessionConfig.sessionId = sessionId
      }

      // Try WebRTC connection first
      const webrtcConnected = await this.webRTCManager.connectToSignalingServer(this.signalingConfig.url)
      
      if (webrtcConnected) {
        this.fallbackMode = false
        this.log('Connected via WebRTC', 'info')
      } else {
        // Activate WebSocket fallback
        this.fallbackManager.activateFallback()
        await this.fallbackManager.connectToFallbackServer()
        this.fallbackMode = true
        this.log('WebRTC failed, using WebSocket fallback', 'warn')
      }

      this.isConnected = true
      this.startGameStateSync()
      this.startConnectionHealthCheck()

      this.log(`Connected to game session: ${this.gameSessionConfig.sessionId}`, 'info')
      this.eventManager.emit('pwa-webrtc:session:connected', {
        sessionId: this.gameSessionConfig.sessionId,
        fallbackMode: this.fallbackMode,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to connect to game session: ${error}`, 'error')
      return false
    }
  }

  public async createGameSession(config: Partial<GameSessionConfig> = {}): Promise<string> {
    try {
      this.gameSessionConfig = { ...this.gameSessionConfig, ...config }
      this.gameSessionConfig.sessionId = this.generateSessionId()

      await this.connectToGameSession()

      this.log(`Created game session: ${this.gameSessionConfig.sessionId}`, 'info')
      this.eventManager.emit('pwa-webrtc:session:created', {
        sessionId: this.gameSessionConfig.sessionId,
        config: this.gameSessionConfig,
        timestamp: Date.now()
      })

      return this.gameSessionConfig.sessionId
    } catch (error) {
      this.log(`Failed to create game session: ${error}`, 'error')
      throw error
    }
  }

  public async joinGameSession(sessionId: string, playerName: string): Promise<boolean> {
    try {
      this.gameSessionConfig.sessionId = sessionId
      this.localPlayerData.name = playerName

      const connected = await this.connectToGameSession(sessionId)
      if (!connected) {
        return false
      }

      // Request to join the session
      await this.webRTCManager.sendGameData('server', {
        type: 'join-session',
        sessionId,
        playerData: this.localPlayerData
      })

      this.log(`Joined game session: ${sessionId}`, 'info')
      this.eventManager.emit('pwa-webrtc:session:joined', {
        sessionId,
        playerName,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to join game session: ${error}`, 'error')
      return false
    }
  }

  private startGameStateSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
    }

    // Sync game state every 16ms (60 FPS) for low latency
    this.syncInterval = setInterval(() => {
      this.syncGameState()
    }, 16)
  }

  private stopGameStateSync(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval)
      this.syncInterval = null
    }
  }

  private syncGameState(): void {
    try {
      // Update local player data
      this.localPlayerData.lastUpdate = Date.now()
      this.gameStateSync.players.set(this.localPlayerData.id, { ...this.localPlayerData })

      const gameStateData = {
        type: 'game-state-sync',
        sessionId: this.gameSessionConfig.sessionId,
        playerData: this.localPlayerData,
        timestamp: Date.now(),
        sequence: this.gameStateSync.sequence++
      }

      if (this.fallbackMode) {
        // Send via WebSocket fallback
        this.fallbackManager.sendMessage({
          type: 'game-data',
          from: this.localPlayerData.id,
          to: 'broadcast',
          data: gameStateData,
          priority: 'high'
        })
      } else {
        // Send via WebRTC
        const activeConnections = this.webRTCManager.getActiveConnections()
        activeConnections.forEach(peer => {
          this.webRTCManager.sendGameData(peer.id, gameStateData)
        })
      }

      this.lastSyncTime = Date.now()

    } catch (error) {
      this.log(`Failed to sync game state: ${error}`, 'error')
    }
  }

  private handlePeerStateChange(data: any): void {
    const { peerId, state } = data

    if (state === 'connected') {
      this.log(`Peer connected: ${peerId}`, 'info')
      this.eventManager.emit('pwa-webrtc:peer:connected', {
        peerId,
        timestamp: Date.now()
      })
    } else if (state === 'disconnected') {
      this.log(`Peer disconnected: ${peerId}`, 'info')
      this.gameStateSync.players.delete(peerId)
      this.eventManager.emit('pwa-webrtc:peer:disconnected', {
        peerId,
        timestamp: Date.now()
      })
    }
  }

  private handleGameDataReceived(data: any): void {
    const { peerId, message } = data

    try {
      switch (message.type) {
        case 'game-state-sync':
          this.handleGameStateSync(peerId, message)
          break
        case 'player-action':
          this.handlePlayerAction(peerId, message)
          break
        case 'chat-message':
          this.handleChatMessage(peerId, message)
          break
        case 'voice-data':
          this.handleVoiceData(peerId, message)
          break
        default:
          this.log(`Unknown game data type: ${message.type}`, 'warn')
      }
    } catch (error) {
      this.log(`Failed to handle game data: ${error}`, 'error')
    }
  }

  private handleGameStateSync(peerId: string, message: any): void {
    if (message.playerData && message.playerData.id !== this.localPlayerData.id) {
      this.gameStateSync.players.set(peerId, message.playerData)
      
      this.eventManager.emit('pwa-webrtc:player:state-updated', {
        peerId,
        playerData: message.playerData,
        timestamp: Date.now()
      })
    }
  }

  private handlePlayerAction(peerId: string, message: any): void {
    this.eventManager.emit('pwa-webrtc:player:action', {
      peerId,
      action: message.action,
      data: message.data,
      timestamp: Date.now()
    })
  }

  private handleChatMessage(peerId: string, message: any): void {
    this.eventManager.emit('pwa-webrtc:chat:message', {
      peerId,
      message: message.message,
      timestamp: Date.now()
    })
  }

  private handleVoiceData(peerId: string, message: any): void {
    this.eventManager.emit('pwa-webrtc:voice:data', {
      peerId,
      audioData: message.audioData,
      timestamp: Date.now()
    })
  }

  private handleConnectionRequest(data: any): void {
    const { peerId, metadata } = data
    
    // Auto-accept connection requests for now
    this.webRTCManager.createPeerConnection(peerId, metadata)
    
    this.log(`Accepted connection request from: ${peerId}`, 'info')
  }

  private updateLocalPlayerPosition(data: any): void {
    this.localPlayerData.position = data.position
    this.localPlayerData.rotation = data.rotation
  }

  private updateLocalPlayerHealth(data: any): void {
    this.localPlayerData.health = data.health
  }

  private updateLocalPlayerEnergy(data: any): void {
    this.localPlayerData.energy = data.energy
  }

  private handleFallbackMessageReceived(data: any): void {
    const { message } = data
    
    try {
      switch (message.type) {
        case 'game-data':
          this.handleGameStateSync(message.from, message.data)
          break
        case 'player-action':
          this.handlePlayerAction(message.from, message.data)
          break
        case 'chat-message':
          this.handleChatMessage(message.from, message.data)
          break
        default:
          this.log(`Unknown fallback message type: ${message.type}`, 'warn')
      }
    } catch (error) {
      this.log(`Failed to handle fallback message: ${error}`, 'error')
    }
  }

  private handleFallbackActivated(): void {
    this.fallbackMode = true
    this.log('WebSocket fallback activated', 'info')
    
    this.eventManager.emit('pwa-webrtc:fallback:activated', {
      timestamp: Date.now()
    })
  }

  private handleFallbackDeactivated(): void {
    this.fallbackMode = false
    this.log('WebSocket fallback deactivated', 'info')
    
    this.eventManager.emit('pwa-webrtc:fallback:deactivated', {
      timestamp: Date.now()
    })
  }

  private startConnectionHealthCheck(): void {
    if (this.connectionHealthCheck) {
      clearInterval(this.connectionHealthCheck)
    }

    // Check connection health every 5 seconds
    this.connectionHealthCheck = setInterval(() => {
      this.checkConnectionHealth()
    }, 5000)
  }

  private stopConnectionHealthCheck(): void {
    if (this.connectionHealthCheck) {
      clearInterval(this.connectionHealthCheck)
      this.connectionHealthCheck = null
    }
  }

  private checkConnectionHealth(): void {
    if (!this.isConnected) return

    const now = Date.now()
    const timeSinceLastSync = now - this.lastSyncTime

    // If no sync for 10 seconds, consider connection unhealthy
    if (timeSinceLastSync > 10000) {
      this.log('Connection health check failed, activating fallback', 'warn')
      
      if (!this.fallbackMode) {
        this.fallbackManager.activateFallback()
        this.fallbackManager.connectToFallbackServer()
      }
    }

    // Try to recover WebRTC if fallback is active but WebRTC might be working
    if (this.fallbackMode && this.webRTCManager.getActiveConnections().length > 0) {
      this.log('WebRTC connections detected, attempting to deactivate fallback', 'info')
      this.fallbackManager.deactivateFallback()
    }
  }

  private handleOfflineActionSync(data: any): void {
    const { action } = data
    
    try {
      // Re-send the action using the appropriate method
      switch (action.type) {
        case 'player-action':
          this.sendPlayerActionDirect(action.action, action.data)
          break
        case 'chat-message':
          this.sendChatMessageDirect(action.data.message)
          break
        case 'player-move':
          this.updateLocalPlayerPosition(action.data)
          break
        default:
          this.log(`Unknown offline action type: ${action.type}`, 'warn')
      }
    } catch (error) {
      this.log(`Failed to sync offline action: ${error}`, 'error')
    }
  }

  private handleOfflineQueueOnline(data: any): void {
    this.log(`Device came online after ${Math.floor(data.offlineDuration / 1000)}s offline`, 'info')
    this.log(`Syncing ${data.queuedActions} queued actions`, 'info')
    
    // Trigger immediate sync of queued actions
    this.offlineQueueManager.syncQueuedActions()
  }

  private handleOfflineQueueOffline(): void {
    this.log('Device went offline, actions will be queued', 'warn')
  }

  private handleBackgroundSyncConnectionRestored(data: any): void {
    this.log(`Background sync triggered on connection restore after ${Math.floor(data.disconnectionDuration / 1000)}s offline`, 'info')
    
    // Trigger immediate game state sync
    this.syncGameState()
  }

  private handleBackgroundSyncGameState(data: any): void {
    this.log(`Background sync game state: ${data.taskId}`, 'info')
    
    // Update local game state
    this.localPlayerData.lastUpdate = Date.now()
    this.gameStateSync.players.set(this.localPlayerData.id, { ...this.localPlayerData })
  }

  private handleBackgroundSyncPlayerData(data: any): void {
    this.log(`Background sync player data: ${data.taskId}`, 'info')
    
    // Update player data from background sync
    if (data.data.playerData) {
      this.localPlayerData = { ...this.localPlayerData, ...data.data.playerData }
    }
  }

  private handleEnhancementLevelChange(data: any): void {
    this.log(`Enhancement level changed: ${data.previousLevel} → ${data.newLevel}`, 'info')
    
    // Adjust system behavior based on enhancement level
    switch (data.newLevel) {
      case 'offline':
        this.handleOfflineEnhancementLevel()
        break
      case 'basic':
        this.handleBasicEnhancementLevel()
        break
      case 'enhanced':
        this.handleEnhancedEnhancementLevel()
        break
      case 'full':
        this.handleFullEnhancementLevel()
        break
    }
  }

  private handleProgressiveOfflineMode(): void {
    this.log('Progressive enhancement: Entering offline mode', 'warn')
    
    // Ensure offline queue is active
    if (!this.offlineQueueManager.isDeviceOffline()) {
      this.offlineQueueManager.queueAction({
        type: 'system',
        action: 'offline-mode-activated',
        data: { timestamp: Date.now() },
        priority: 'high'
      })
    }
  }

  private handleProgressiveOnlineMode(data: any): void {
    this.log(`Progressive enhancement: Exiting offline mode after ${Math.floor(data.offlineDuration / 1000)}s`, 'info')
    
    // Trigger sync of queued actions
    this.offlineQueueManager.syncQueuedActions()
    
    // Trigger background sync
    this.backgroundSyncManager.triggerBackgroundSync('progressive-online-mode')
  }

  private handleOfflineEnhancementLevel(): void {
    this.log('Enhancement level: Offline - Basic gameplay only', 'info')
    
    // Disable online features
    this.fallbackMode = false
    this.isConnected = false
    
    // Ensure offline queue is working
    this.offlineQueueManager.queueAction({
      type: 'system',
      action: 'offline-level-activated',
      data: { level: 'offline' },
      priority: 'critical'
    })
  }

  private handleBasicEnhancementLevel(): void {
    this.log('Enhancement level: Basic - Online multiplayer with fallback', 'info')
    
    // Enable basic online features
    this.fallbackMode = true
    this.fallbackManager.activateFallback()
  }

  private handleEnhancedEnhancementLevel(): void {
    this.log('Enhancement level: Enhanced - P2P + Background sync', 'info')
    
    // Enable enhanced features
    this.fallbackMode = false
    this.backgroundSyncManager.triggerBackgroundSync('enhanced-level')
  }

  private handleFullEnhancementLevel(): void {
    this.log('Enhancement level: Full - All features available', 'info')
    
    // Enable all features
    this.fallbackMode = false
    this.backgroundSyncManager.triggerBackgroundSync('full-level')
  }

  private handleConnectionManagerConnected(data: any): void {
    this.log(`Connection Manager connected: ${data.connectionId} (${data.isPrimary ? 'Primary' : 'Backup'})`, 'info')
    
    // Update connection status
    this.isConnected = true
    
    // Trigger game state sync if this is the primary connection
    if (data.isPrimary) {
      this.syncGameState()
    }
  }

  private handleConnectionManagerDisconnected(data: any): void {
    this.log(`Connection Manager disconnected: ${data.connectionId}`, 'warn')
    
    // Check if we still have active connections
    const activeConnections = this.connectionManager.getActiveConnections()
    if (activeConnections.length === 0) {
      this.isConnected = false
    }
  }

  private handleConnectionManagerMessage(data: any): void {
    const { connectionId, message } = data
    
    this.log(`Connection Manager message received from ${connectionId}: ${message.type}`, 'info')
    
    // Route message to appropriate handler
    switch (message.type) {
      case 'game-data':
        this.handleServerGameData(connectionId, message.data)
        break
      case 'player-action':
        this.handleServerPlayerAction(connectionId, message.action, message.data)
        break
      case 'chat-message':
        this.handleServerChatMessage(connectionId, message.message)
        break
      case 'system':
        this.handleServerSystemMessage(connectionId, message.data)
        break
      default:
        this.log(`Unknown server message type: ${message.type}`, 'warn')
    }
  }

  private handleServerGameData(connectionId: string, data: any): void {
    // Update game state from server
    if (data.playerData) {
      this.gameStateSync.players.set(data.playerData.id, data.playerData)
    }
    
    this.log(`Game data received from server ${connectionId}`, 'info')
  }

  private handleServerPlayerAction(connectionId: string, action: string, data: any): void {
    // Handle player action from server
    this.log(`Player action received from server ${connectionId}: ${action}`, 'info')
    
    this.eventManager.emit('pwa-webrtc:server:player-action', {
      connectionId,
      action,
      data,
      timestamp: Date.now()
    })
  }

  private handleServerChatMessage(connectionId: string, message: string): void {
    // Handle chat message from server
    this.log(`Chat message received from server ${connectionId}: ${message}`, 'info')
    
    this.eventManager.emit('pwa-webrtc:server:chat-message', {
      connectionId,
      message,
      timestamp: Date.now()
    })
  }

  private handleServerSystemMessage(connectionId: string, data: any): void {
    // Handle system message from server
    this.log(`System message received from server ${connectionId}`, 'info')
    
    this.eventManager.emit('pwa-webrtc:server:system', {
      connectionId,
      data,
      timestamp: Date.now()
    })
  }

  private sendPlayerActionDirect(action: string, data: any = {}): void {
    const actionData = {
      type: 'player-action',
      action,
      data,
      timestamp: Date.now()
    }

    if (this.fallbackMode) {
      this.fallbackManager.sendMessage({
        type: 'player-action',
        from: this.localPlayerData.id,
        to: 'broadcast',
        data: actionData,
        priority: 'normal'
      })
    } else {
      const activeConnections = this.webRTCManager.getActiveConnections()
      activeConnections.forEach(peer => {
        this.webRTCManager.sendGameData(peer.id, actionData)
      })
    }
  }

  private sendChatMessageDirect(message: string): void {
    const chatData = {
      type: 'chat-message',
      message,
      timestamp: Date.now()
    }

    if (this.fallbackMode) {
      this.fallbackManager.sendMessage({
        type: 'chat-message',
        from: this.localPlayerData.id,
        to: 'broadcast',
        data: chatData,
        priority: 'low'
      })
    } else {
      const activeConnections = this.webRTCManager.getActiveConnections()
      activeConnections.forEach(peer => {
        this.webRTCManager.sendGameData(peer.id, chatData)
      })
    }
  }

  public sendPlayerAction(action: string, data: any = {}): void {
    const actionData = {
      type: 'player-action',
      action,
      data,
      timestamp: Date.now()
    }

    if (this.fallbackMode) {
      // Send via WebSocket fallback
      this.fallbackManager.sendMessage({
        type: 'player-action',
        from: this.localPlayerData.id,
        to: 'broadcast',
        data: actionData,
        priority: 'normal'
      })
    } else {
      // Send via WebRTC
      const activeConnections = this.webRTCManager.getActiveConnections()
      activeConnections.forEach(peer => {
        this.webRTCManager.sendGameData(peer.id, actionData)
      })
    }
  }

  public sendChatMessage(message: string): void {
    const chatData = {
      type: 'chat-message',
      message,
      timestamp: Date.now()
    }

    // Check if device is offline
    if (this.offlineQueueManager.isDeviceOffline()) {
      // Queue the chat message for later sync
      this.offlineQueueManager.queueAction({
        type: 'chat-message',
        action: 'send-message',
        data: { message },
        priority: 'low'
      })
      return
    }

    if (this.fallbackMode) {
      // Send via WebSocket fallback
      this.fallbackManager.sendMessage({
        type: 'chat-message',
        from: this.localPlayerData.id,
        to: 'broadcast',
        data: chatData,
        priority: 'low'
      })
    } else {
      // Send via WebRTC
      const activeConnections = this.webRTCManager.getActiveConnections()
      activeConnections.forEach(peer => {
        this.webRTCManager.sendGameData(peer.id, chatData)
      })
    }
  }

  public getConnectionStats(): ConnectionStats {
    return this.webRTCManager.getConnectionStats()
  }

  public getFallbackStats(): any {
    return this.fallbackManager.getFallbackStats()
  }

  public isFallbackMode(): boolean {
    return this.fallbackMode
  }

  public getServerRelayInfo(): any {
    return this.fallbackManager.getServerRelayInfo()
  }

  public getOfflineQueueStats(): any {
    return this.offlineQueueManager.getQueueStats()
  }

  public getQueuedActions(): OfflineAction[] {
    return this.offlineQueueManager.getQueuedActions()
  }

  public isDeviceOffline(): boolean {
    return this.offlineQueueManager.isDeviceOffline()
  }

  public getOfflineDuration(): number {
    return this.offlineQueueManager.getOfflineDuration()
  }

  public clearOfflineQueue(): void {
    this.offlineQueueManager.clearQueue()
  }

  public getBackgroundSyncStats(): any {
    return this.backgroundSyncManager.getSyncStats()
  }

  public getConnectionState(): any {
    return this.backgroundSyncManager.getConnectionState()
  }

  public getSyncTasks(): any[] {
    return this.backgroundSyncManager.getSyncTasks()
  }

  public triggerBackgroundSync(trigger: string): void {
    this.backgroundSyncManager.triggerBackgroundSync(trigger)
  }

  public getProgressiveEnhancementStats(): any {
    return this.progressiveEnhancementManager.getStats()
  }

  public getCurrentEnhancementLevel(): any {
    return this.progressiveEnhancementManager.getCurrentEnhancementLevel()
  }

  public getCapabilities(): any {
    return this.progressiveEnhancementManager.getCapabilities()
  }

  public isFeatureEnabled(featureId: string): boolean {
    return this.progressiveEnhancementManager.isFeatureEnabled(featureId)
  }

  public getAvailableFeatures(): string[] {
    return this.progressiveEnhancementManager.getAvailableFeatures()
  }

  public getUnavailableFeatures(): string[] {
    return this.progressiveEnhancementManager.getUnavailableFeatures()
  }

  public getConnectionManagerStats(): any {
    return this.connectionManager.getStats()
  }

  public getAllConnections(): any[] {
    return this.connectionManager.getAllConnections()
  }

  public getActiveConnections(): any[] {
    return this.connectionManager.getActiveConnections()
  }

  public getPrimaryConnection(): any {
    return this.connectionManager.getPrimaryConnection()
  }

  public connectToServer(serverUrl?: string): Promise<string> {
    return this.connectionManager.connect(serverUrl)
  }

  public disconnectFromServer(connectionId?: string): void {
    this.connectionManager.disconnect(connectionId)
  }

  public sendServerMessage(connectionId: string, message: any): boolean {
    return this.connectionManager.sendMessage(connectionId, message)
  }

  public broadcastServerMessage(message: any): number {
    return this.connectionManager.broadcastMessage(message)
  }

  public getGameSessionInfo(): GameSessionConfig {
    return { ...this.gameSessionConfig }
  }

  public getPlayerData(peerId: string): PlayerData | undefined {
    return this.gameStateSync.players.get(peerId)
  }

  public getAllPlayers(): PlayerData[] {
    return Array.from(this.gameStateSync.players.values())
  }

  public disconnect(): void {
    this.stopGameStateSync()
    this.stopConnectionHealthCheck()
    this.webRTCManager.disconnectAll()
    this.fallbackManager.disconnect()
    this.isConnected = false
    this.fallbackMode = false
    
    this.log('Disconnected from game session', 'info')
    this.eventManager.emit('pwa-webrtc:session:disconnected', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    console[level](`[PWAWebRTCSystem] ${message}`)
  }

  // Room Management Methods
  public createRoom(questInstance: Omit<QuestInstance, 'id' | 'createdAt' | 'currentPlayers' | 'status'>): string {
    return this.roomManager.createRoom(questInstance)
  }

  public joinRoom(roomId: string, playerInfo: Omit<PlayerRoomInfo, 'joinTime' | 'isReady' | 'isLeader'>): boolean {
    return this.roomManager.joinRoom(roomId, playerInfo)
  }

  public leaveRoom(roomId: string, playerId: string): boolean {
    return this.roomManager.leaveRoom(roomId, playerId)
  }

  public startRoom(roomId: string, leaderId: string): boolean {
    return this.roomManager.startRoom(roomId, leaderId)
  }

  public completeRoom(roomId: string, success: boolean = true): boolean {
    return this.roomManager.completeRoom(roomId, success)
  }

  public setPlayerReady(roomId: string, playerId: string, ready: boolean): boolean {
    return this.roomManager.setPlayerReady(roomId, playerId, ready)
  }

  public updateRoomState(roomId: string, gameState: any): boolean {
    return this.roomManager.updateRoomState(roomId, gameState)
  }

  public updatePlayerStats(roomId: string, playerId: string, stats: Partial<PlayerRoomInfo['stats']>): boolean {
    return this.roomManager.updatePlayerStats(roomId, playerId, stats)
  }

  public getRoom(roomId: string): RoomState | undefined {
    return this.roomManager.getRoom(roomId)
  }

  public getAllRooms(): RoomState[] {
    return this.roomManager.getAllRooms()
  }

  public getActiveRooms(): RoomState[] {
    return this.roomManager.getActiveRooms()
  }

  public getPlayerRoom(playerId: string): string | undefined {
    return this.roomManager.getPlayerRoom(playerId)
  }

  public getRoomsByQuest(questId: string): RoomState[] {
    return this.roomManager.getRoomsByQuest(questId)
  }

  public getRoomStats(): RoomStats {
    return this.roomManager.getStats()
  }

  public updateRoomConfig(newConfig: Partial<RoomManager['config']>): void {
    this.roomManager.updateConfig(newConfig)
  }

  // Position Sync Methods
  public updatePlayerPosition(playerId: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number }, velocity: { x: number; y: number; z: number }, animationState: string = 'idle'): void {
    this.positionSyncManager.updatePlayerPosition(playerId, position, rotation, velocity, animationState)
  }

  public updatePetPosition(petId: string, ownerId: string, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number }, velocity: { x: number; y: number; z: number }, animationState: string = 'idle', behaviorState: string = 'following'): void {
    this.positionSyncManager.updatePetPosition(petId, ownerId, position, rotation, velocity, animationState, behaviorState)
  }

  public syncPositions(): void {
    this.positionSyncManager.syncPositions()
  }

  public interpolatePosition(entityId: string, targetPosition: { x: number; y: number; z: number }, duration?: number): void {
    this.positionSyncManager.interpolatePosition(entityId, targetPosition, duration)
  }

  public predictPosition(entityId: string, currentPosition: { x: number; y: number; z: number }, velocity: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
    return this.positionSyncManager.predictPosition(entityId, currentPosition, velocity)
  }

  public correctPosition(entityId: string, actualPosition: { x: number; y: number; z: number }, predictedPosition: { x: number; y: number; z: number }): void {
    this.positionSyncManager.correctPosition(entityId, actualPosition, predictedPosition)
  }

  public getPlayerPosition(playerId: string): PlayerPositionData | undefined {
    return this.positionSyncManager.getPlayerPosition(playerId)
  }

  public getPetPosition(petId: string): PetPositionData | undefined {
    return this.positionSyncManager.getPetPosition(petId)
  }

  public getAllPlayerPositions(): Map<string, PlayerPositionData> {
    return this.positionSyncManager.getAllPlayerPositions()
  }

  public getAllPetPositions(): Map<string, PetPositionData> {
    return this.positionSyncManager.getAllPetPositions()
  }

  public getPositionHistory(): any[] {
    return this.positionSyncManager.getPositionHistory()
  }

  public getPositionSyncStats(): any {
    return this.positionSyncManager.getStats()
  }

  public updatePositionSyncConfig(newConfig: Partial<PositionSyncConfig>): void {
    this.positionSyncManager.updateConfig(newConfig)
  }

  // Chat Manager Methods
  public sendChatMessage(content: string, channel: 'global' | 'room' | 'private' | 'party' = 'global', roomId?: string, recipientId?: string): Promise<boolean> {
    return this.chatManager.sendMessage({
      senderId: this.localPlayerData.id,
      senderName: this.localPlayerData.name || 'Player',
      content,
      type: 'text',
      channel,
      roomId,
      recipientId
    })
  }

  public createChatChannel(id: string, name: string, type: 'global' | 'room' | 'private' | 'party', settings: any): boolean {
    return this.chatManager.createChannel(id, name, type, settings)
  }

  public joinChatChannel(channelId: string, userId: string): boolean {
    return this.chatManager.joinChannel(channelId, userId)
  }

  public leaveChatChannel(channelId: string, userId: string): boolean {
    return this.chatManager.leaveChannel(channelId, userId)
  }

  public addChatReaction(messageId: string, userId: string, emoji: string): boolean {
    return this.chatManager.addReaction(messageId, userId, emoji)
  }

  public editChatMessage(messageId: string, userId: string, newContent: string): boolean {
    return this.chatManager.editMessage(messageId, userId, newContent)
  }

  public deleteChatMessage(messageId: string, userId: string): boolean {
    return this.chatManager.deleteMessage(messageId, userId)
  }

  public getChatChannel(channelId: string): any {
    return this.chatManager.getChannel(channelId)
  }

  public getAllChatChannels(): any[] {
    return this.chatManager.getAllChannels()
  }

  public getChatChannelMessages(channelId: string): ChatMessage[] {
    return this.chatManager.getChannelMessages(channelId)
  }

  public getChatMessageHistory(): ChatMessage[] {
    return this.chatManager.getMessageHistory()
  }

  public getChatStats(): any {
    return this.chatManager.getStats()
  }

  public getActiveChatUsers(): string[] {
    return this.chatManager.getActiveUsers()
  }

  public updateChatConfig(newConfig: Partial<ChatConfig>): void {
    this.chatManager.updateConfig(newConfig)
  }

  // Matchmaking Manager Methods
  public createPlayerProfile(playerId: string, playerName: string, initialSkillRating: number = 1000): PlayerSkillProfile {
    return this.matchmakingManager.createPlayerProfile(playerId, playerName, initialSkillRating)
  }

  public joinMatchmakingQueue(playerId: string, preferences: Partial<MatchmakingPreferences> = {}): boolean {
    return this.matchmakingManager.joinMatchmakingQueue(playerId, preferences)
  }

  public leaveMatchmakingQueue(playerId: string): boolean {
    return this.matchmakingManager.leaveMatchmakingQueue(playerId)
  }

  public updatePlayerPerformance(playerId: string, performance: any): void {
    this.matchmakingManager.updatePlayerPerformance(playerId, performance)
  }

  public updateBehaviorMetrics(playerId: string, metrics: any): void {
    this.matchmakingManager.updateBehaviorMetrics(playerId, metrics)
  }

  public getPlayerProfile(playerId: string): PlayerSkillProfile | undefined {
    return this.matchmakingManager.getPlayerProfile(playerId)
  }

  public getAllPlayerProfiles(): PlayerSkillProfile[] {
    return this.matchmakingManager.getAllPlayerProfiles()
  }

  public getMatchmakingQueue(): any[] {
    return this.matchmakingManager.getMatchmakingQueue()
  }

  public getActiveMatches(): MatchResult[] {
    return this.matchmakingManager.getActiveMatches()
  }

  public getMatchHistory(): MatchResult[] {
    return this.matchmakingManager.getMatchHistory()
  }

  public getMatchmakingStats(): any {
    return this.matchmakingManager.getStats()
  }

  public updateMatchmakingConfig(newConfig: any): void {
    this.matchmakingManager.updateConfig(newConfig)
  }

  // State Sync Manager Methods
  public createGameState(gameId: string): GameState {
    return this.stateSyncManager.createGameState(gameId)
  }

  public addPlayerAction(playerId: string, action: PlayerAction): boolean {
    return this.stateSyncManager.addPlayerAction(playerId, action)
  }

  public addPetBehavior(petId: string, behavior: PetBehavior): boolean {
    return this.stateSyncManager.addPetBehavior(petId, behavior)
  }

  public updatePlayerState(gameId: string, playerId: string, playerState: PlayerState): boolean {
    return this.stateSyncManager.updatePlayerState(gameId, playerId, playerState)
  }

  public updatePetState(gameId: string, petId: string, petState: PetState): boolean {
    return this.stateSyncManager.updatePetState(gameId, petId, petState)
  }

  public updateWorldState(gameId: string, worldState: any): boolean {
    return this.stateSyncManager.updateWorldState(gameId, worldState)
  }

  public updateQuestState(gameId: string, questState: any): boolean {
    return this.stateSyncManager.updateQuestState(gameId, questState)
  }

  public synchronizeState(gameId: string): boolean {
    return this.stateSyncManager.synchronizeState(gameId)
  }

  public resolveStateConflict(conflictId: string, resolution: any): boolean {
    return this.stateSyncManager.resolveConflict(conflictId, resolution)
  }

  public getGameState(gameId: string): GameState | undefined {
    return this.stateSyncManager.getGameState(gameId)
  }

  public getAllGameStates(): GameState[] {
    return this.stateSyncManager.getAllGameStates()
  }

  public getStateHistory(gameId: string): GameState[] {
    return this.stateSyncManager.getStateHistory(gameId)
  }

  public getPendingActions(playerId: string): PlayerAction[] {
    return this.stateSyncManager.getPendingActions(playerId)
  }

  public getPendingBehaviors(petId: string): PetBehavior[] {
    return this.stateSyncManager.getPendingBehaviors(petId)
  }

  public getStateConflicts(): any[] {
    return this.stateSyncManager.getConflicts()
  }

  public getStateSyncStats(): any {
    return this.stateSyncManager.getStats()
  }

  public updateStateSyncConfig(newConfig: any): void {
    this.stateSyncManager.updateConfig(newConfig)
  }

  // Latency Compensation Manager Methods
  public async measureLatency(): Promise<LatencyMeasurement> {
    return this.latencyCompensationManager.measureLatency()
  }

  public predictEntityState(entityId: string, entityType: string, currentState: any): PredictionState | null {
    return this.latencyCompensationManager.predictEntityState(entityId, entityType, currentState)
  }

  public applyLagCompensation(playerId: string, actionType: string, actionData: any): LagCompensationData | null {
    return this.latencyCompensationManager.applyLagCompensation(playerId, actionType, actionData)
  }

  public rollbackEntityState(entityId: string, targetTimestamp: number): boolean {
    return this.latencyCompensationManager.rollbackEntityState(entityId, targetTimestamp)
  }

  public interpolateEntityState(entityId: string, fromState: any, toState: any, progress: number): any {
    return this.latencyCompensationManager.interpolateEntityState(entityId, fromState, toState, progress)
  }

  public extrapolateEntityState(entityId: string, currentState: any, velocity: any, timeDelta: number): any {
    return this.latencyCompensationManager.extrapolateEntityState(entityId, currentState, velocity, timeDelta)
  }

  public getCurrentLatency(): LatencyMeasurement | null {
    return this.latencyCompensationManager.getCurrentLatency()
  }

  public getLatencyMeasurements(): LatencyMeasurement[] {
    return this.latencyCompensationManager.getLatencyMeasurements()
  }

  public getPredictionStates(entityId: string): PredictionState[] {
    return this.latencyCompensationManager.getPredictionStates(entityId)
  }

  public getLagCompensationQueue(): LagCompensationData[] {
    return this.latencyCompensationManager.getLagCompensationQueue()
  }

  public getLatencyCompensationStats(): any {
    return this.latencyCompensationManager.getStats()
  }

  public updateLatencyCompensationConfig(newConfig: any): void {
    this.latencyCompensationManager.updateConfig(newConfig)
  }

  // Anti-Cheat Manager Methods
  public validatePlayerMovement(playerId: string, movement: PlayerMovement): boolean {
    return this.antiCheatManager.validatePlayerMovement(playerId, movement)
  }

  public validatePlayerAction(playerId: string, action: PlayerAction): boolean {
    return this.antiCheatManager.validatePlayerAction(playerId, action)
  }

  public detectSpeedHack(playerId: string, movement: PlayerMovement): boolean {
    return this.antiCheatManager.detectSpeedHack(playerId, movement)
  }

  public detectTeleportation(playerId: string, movement: PlayerMovement): boolean {
    return this.antiCheatManager.detectTeleportation(playerId, movement)
  }

  public validatePlayerResource(playerId: string, resourceData: any): boolean {
    return this.antiCheatManager.validatePlayerResource(playerId, resourceData)
  }

  public detectActionSpam(playerId: string, action: PlayerAction): boolean {
    return this.antiCheatManager.detectActionSpam(playerId, action)
  }

  public getPlayerProfile(playerId: string): PlayerProfile | null {
    return this.antiCheatManager.getPlayerProfile(playerId)
  }

  public getAllPlayerProfiles(): PlayerProfile[] {
    return this.antiCheatManager.getAllPlayerProfiles()
  }

  public getAntiCheatStats(): any {
    return this.antiCheatManager.getStats()
  }

  public banPlayer(playerId: string, reason: string, duration?: number): void {
    this.antiCheatManager.banPlayer(playerId, reason, duration)
  }

  public unbanPlayer(playerId: string): void {
    this.antiCheatManager.unbanPlayer(playerId)
  }

  public isPlayerBanned(playerId: string): boolean {
    return this.antiCheatManager.isPlayerBanned(playerId)
  }

  public updateAntiCheatConfig(newConfig: any): void {
    this.antiCheatManager.updateConfig(newConfig)
  }

  // Connection Quality Manager API
  public getCurrentConnectionQuality(): any {
    return this.connectionQualityManager.getCurrentQuality()
  }

  public getNetworkMetrics(): any {
    return this.connectionQualityManager.getNetworkMetrics()
  }

  public getCurrentFallbackMode(): string {
    return this.connectionQualityManager.getCurrentFallbackMode()
  }

  public getAllFallbackModes(): Map<string, any> {
    return this.connectionQualityManager.getAllFallbackModes()
  }

  public getConnectionQualityHistory(): any[] {
    return this.connectionQualityManager.getQualityHistory()
  }

  public getConnectionQualityStats(): any {
    return this.connectionQualityManager.getStats()
  }

  public updateConnectionQualityConfig(newConfig: any): void {
    this.connectionQualityManager.updateConfig(newConfig)
  }

  public forceFallbackMode(mode: string): void {
    this.connectionQualityManager.forceFallbackMode(mode)
  }

  // Adaptive Sync Manager API
  public getCurrentSyncRate(): number {
    return this.adaptiveSyncManager.getCurrentRate()
  }

  public getTargetSyncRate(): number {
    return this.adaptiveSyncManager.getTargetRate()
  }

  public getSyncState(): any {
    return this.adaptiveSyncManager.getSyncState()
  }

  public getSyncMetrics(): any {
    return this.adaptiveSyncManager.getSyncMetrics()
  }

  public getRateHistory(): number[] {
    return this.adaptiveSyncManager.getRateHistory()
  }

  public getPerformanceHistory(): number[] {
    return this.adaptiveSyncManager.getPerformanceHistory()
  }

  public updateSyncConfig(newConfig: any): void {
    this.adaptiveSyncManager.updateConfig(newConfig)
  }

  public forceSyncRate(rate: number): void {
    this.adaptiveSyncManager.forceSyncRate(rate)
  }

  public resetSyncToDefault(): void {
    this.adaptiveSyncManager.resetToDefault()
  }

  public registerSyncCallback(id: string, callback: (rate: number) => void): void {
    this.adaptiveSyncManager.registerSyncCallback(id, callback)
  }

  public unregisterSyncCallback(id: string): void {
    this.adaptiveSyncManager.unregisterSyncCallback(id)
  }

  // Fallback Mode Manager API
  public getCurrentMode(): string {
    return this.fallbackModeManager.getCurrentMode()
  }

  public getPreviousMode(): string {
    return this.fallbackModeManager.getPreviousMode()
  }

  public getModeHistory(): any[] {
    return this.fallbackModeManager.getModeHistory()
  }

  public getFallbackStats(): any {
    return this.fallbackModeManager.getStats()
  }

  public getModeDistribution(): Map<string, number> {
    return this.fallbackModeManager.getModeDistribution()
  }

  public getFallbackConfig(): any {
    return this.fallbackModeManager.getConfig()
  }

  public updateFallbackConfig(newConfig: any): void {
    this.fallbackModeManager.updateConfig(newConfig)
  }

  public forceMode(mode: string, reason?: string): void {
    this.fallbackModeManager.forceMode(mode, reason)
  }

  public setManualOverride(mode: string, enabled: boolean, reason?: string): void {
    this.fallbackModeManager.setManualOverride(mode, enabled, reason)
  }

  public clearManualOverride(mode: string): void {
    this.fallbackModeManager.clearManualOverride(mode)
  }

  public clearAllManualOverrides(): void {
    this.fallbackModeManager.clearAllManualOverrides()
  }

  public getManualOverrides(): Map<string, any> {
    return this.fallbackModeManager.getManualOverrides()
  }

  public resetFallbackStats(): void {
    this.fallbackModeManager.resetStats()
  }

  public isRecoveryInProgress(): boolean {
    return this.fallbackModeManager.isRecoveryInProgress()
  }

  public getRecoveryAttempts(): number {
    return this.fallbackModeManager.getRecoveryAttempts()
  }

  // Device Manager API
  public getCurrentDevice(): DeviceInfo | null {
    return this.deviceManager.getCurrentDevice()
  }

  public getAllDevices(): DeviceInfo[] {
    return this.deviceManager.getAllDevices()
  }

  public getDevice(deviceId: string): DeviceInfo | undefined {
    return this.deviceManager.getDevice(deviceId)
  }

  public getDeviceSyncData(deviceId: string): DeviceSyncData | undefined {
    return this.deviceManager.getDeviceSyncData(deviceId)
  }

  public getAllSyncData(): Map<string, DeviceSyncData> {
    return this.deviceManager.getAllSyncData()
  }

  public getDeviceStats(): any {
    return this.deviceManager.getStats()
  }

  public getDeviceSyncHistory(): any[] {
    return this.deviceManager.getSyncHistory()
  }

  public getDeviceConfig(): any {
    return this.deviceManager.getConfig()
  }

  public updateDeviceConfig(newConfig: any): void {
    this.deviceManager.updateConfig(newConfig)
  }

  public forceSyncDevice(deviceId: string): Promise<void> {
    return this.deviceManager.forceSyncDevice(deviceId)
  }

  public forceSyncAllDevices(): Promise<void> {
    return this.deviceManager.forceSyncAllDevices()
  }

  public removeDevice(deviceId: string): void {
    this.deviceManager.removeDevice(deviceId)
  }

  public resetDeviceStats(): void {
    this.deviceManager.resetStats()
  }

  // Progress Sync Manager API
  public getCurrentProgress(): GameProgress | null {
    return this.progressSyncManager.getCurrentProgress()
  }

  public updateProgress(progress: Partial<GameProgress>): void {
    this.progressSyncManager.updateProgress(progress)
  }

  public getProgressSyncStats(): any {
    return this.progressSyncManager.getStats()
  }

  public getProgressSyncHistory(): any[] {
    return this.progressSyncManager.getSyncHistory()
  }

  public getConflictHistory(): SyncConflict[] {
    return this.progressSyncManager.getConflictHistory()
  }

  public getProgressSyncConfig(): any {
    return this.progressSyncManager.getConfig()
  }

  public updateProgressSyncConfig(newConfig: any): void {
    this.progressSyncManager.updateConfig(newConfig)
  }

  public forceSyncWithDevice(deviceId: string): Promise<any> {
    return this.progressSyncManager.forceSyncWithDevice(deviceId)
  }

  public forceSyncWithAllDevices(): Promise<any[]> {
    return this.progressSyncManager.forceSyncWithAllDevices()
  }

  public resolveConflict(conflict: SyncConflict, resolution: 'local' | 'remote' | 'merge'): void {
    this.progressSyncManager.resolveConflict(conflict, resolution)
  }

  public resetProgressSyncStats(): void {
    this.progressSyncManager.resetStats()
  }

  // Cloud Storage Manager API
  public getBackups(): CloudBackup[] {
    return this.cloudStorageManager.getBackups()
  }

  public getBackup(backupId: string): CloudBackup | undefined {
    return this.cloudStorageManager.getBackup(backupId)
  }

  public getCloudStorageStats(): any {
    return this.cloudStorageManager.getStats()
  }

  public getCloudStorageOperations(): any[] {
    return this.cloudStorageManager.getOperations()
  }

  public getCloudStorageConfig(): any {
    return this.cloudStorageManager.getConfig()
  }

  public updateCloudStorageConfig(newConfig: any): void {
    this.cloudStorageManager.updateConfig(newConfig)
  }

  public restoreBackup(backupId: string): Promise<GameProgress> {
    return this.cloudStorageManager.restoreBackup(backupId)
  }

  public deleteBackup(backupId: string): Promise<void> {
    return this.cloudStorageManager.deleteBackup(backupId)
  }

  public cleanupOldBackups(): Promise<void> {
    return this.cloudStorageManager.cleanupOldBackups()
  }

  public forceBackup(): Promise<CloudBackup> {
    return this.cloudStorageManager.forceBackup()
  }

  public resetCloudStorageStats(): void {
    this.cloudStorageManager.resetStats()
  }

  // Conflict Resolution Manager API
  public getActiveConflicts(): SyncConflict[] {
    return this.conflictResolutionManager.getActiveConflicts()
  }

  public getConflictResolutionHistory(): SyncConflict[] {
    return this.conflictResolutionManager.getConflictHistory()
  }

  public getConflictAnalyses(): ConflictAnalysis[] {
    return this.conflictResolutionManager.getConflictAnalyses()
  }

  public getResolutionRules(): any[] {
    return this.conflictResolutionManager.getResolutionRules()
  }

  public getConflictResolutionStats(): any {
    return this.conflictResolutionManager.getStats()
  }

  public getConflictResolutionConfig(): any {
    return this.conflictResolutionManager.getConfig()
  }

  public updateConflictResolutionConfig(newConfig: any): void {
    this.conflictResolutionManager.updateConfig(newConfig)
  }

  public addResolutionRule(rule: any): void {
    this.conflictResolutionManager.addResolutionRule(rule)
  }

  public removeResolutionRule(ruleId: string): void {
    this.conflictResolutionManager.removeResolutionRule(ruleId)
  }

  public updateResolutionRule(ruleId: string, updates: any): void {
    this.conflictResolutionManager.updateResolutionRule(ruleId, updates)
  }

  public resolveConflictManually(conflict: SyncConflict, resolution: 'local' | 'remote' | 'merge'): void {
    this.conflictResolutionManager.resolveConflictManually(conflict, resolution)
  }

  public clearActiveConflicts(): void {
    this.conflictResolutionManager.clearActiveConflicts()
  }

  public resetConflictResolutionStats(): void {
    this.conflictResolutionManager.resetStats()
  }

  // Room Manager Event Handlers
  private handleRoomCreated(data: any): void {
    this.log(`Room created: ${data.roomId}`, 'info')
    this.eventManager.emit('pwa-webrtc:room-created', data)
  }

  private handlePlayerJoinedRoom(data: any): void {
    this.log(`Player joined room: ${data.playerInfo.playerName} -> ${data.roomId}`, 'info')
    this.eventManager.emit('pwa-webrtc:player-joined-room', data)
  }

  private handlePlayerLeftRoom(data: any): void {
    this.log(`Player left room: ${data.playerInfo.playerName} -> ${data.roomId}`, 'info')
    this.eventManager.emit('pwa-webrtc:player-left-room', data)
  }

  private handleRoomStarted(data: any): void {
    this.log(`Room started: ${data.roomId}`, 'info')
    this.eventManager.emit('pwa-webrtc:room-started', data)
  }

  private handleRoomCompleted(data: any): void {
    this.log(`Room completed: ${data.roomId} (success: ${data.success})`, 'info')
    this.eventManager.emit('pwa-webrtc:room-completed', data)
  }

  private handleRoomStateUpdated(data: any): void {
    this.eventManager.emit('pwa-webrtc:room-state-updated', data)
  }

  // Position Sync Event Handlers
  private handlePositionsSynced(data: any): void {
    const playerCount = data.snapshot?.players?.size || 0
    const petCount = data.snapshot?.pets?.size || 0
    
    // Only log when there are players/pets or when counts change
    if (playerCount > 0 || petCount > 0 || 
        playerCount !== this.lastLoggedPlayerCount || 
        petCount !== this.lastLoggedPetCount) {
      this.log(`Positions synced: ${playerCount} players, ${petCount} pets`, 'debug')
      this.lastLoggedPlayerCount = playerCount
      this.lastLoggedPetCount = petCount
    }
    
    this.eventManager.emit('pwa-webrtc:positions-synced', data)
  }

  private handlePositionsReceived(data: any): void {
    const playerCount = data.snapshot?.players?.size || 0
    const petCount = data.snapshot?.pets?.size || 0
    this.log(`Positions received: ${playerCount} players, ${petCount} pets`, 'debug')
    this.eventManager.emit('pwa-webrtc:positions-received', data)
  }

  private handlePlayerPositionUpdated(data: any): void {
    this.log(`Player position updated: ${data.playerId}`, 'debug')
    this.eventManager.emit('pwa-webrtc:player-position-updated', data)
  }

  private handlePetPositionUpdated(data: any): void {
    this.log(`Pet position updated: ${data.petId}`, 'debug')
    this.eventManager.emit('pwa-webrtc:pet-position-updated', data)
  }

  private handlePositionCorrected(data: any): void {
    this.log(`Position corrected: ${data.entityId} (distance: ${data.distance.toFixed(2)})`, 'debug')
    this.eventManager.emit('pwa-webrtc:position-corrected', data)
  }

  // Chat Manager Event Handlers
  private handleChatMessageSent(data: any): void {
    this.log(`Chat message sent: ${data.message.senderName}: ${data.message.content}`, 'debug')
    this.eventManager.emit('pwa-webrtc:chat-message-sent', data)
  }

  private handleChatMessageReceived(data: any): void {
    this.log(`Chat message received: ${data.message.senderName}: ${data.message.content}`, 'debug')
    this.eventManager.emit('pwa-webrtc:chat-message-received', data)
  }

  private handleChatChannelCreated(data: any): void {
    this.log(`Chat channel created: ${data.channel.name}`, 'info')
    this.eventManager.emit('pwa-webrtc:chat-channel-created', data)
  }

  private handleChatReactionAdded(data: any): void {
    this.log(`Chat reaction added: ${data.emoji} by ${data.userId}`, 'debug')
    this.eventManager.emit('pwa-webrtc:chat-reaction-added', data)
  }

  // Matchmaking Manager Event Handlers
  private handleMatchmakingProfileCreated(data: any): void {
    this.log(`Matchmaking profile created: ${data.profile.playerName}`, 'info')
    this.eventManager.emit('pwa-webrtc:matchmaking-profile-created', data)
  }

  private handleMatchmakingPlayerQueued(data: any): void {
    this.log(`Player joined matchmaking queue: ${data.playerId}`, 'info')
    this.eventManager.emit('pwa-webrtc:matchmaking-player-queued', data)
  }

  private handleMatchmakingMatchCreated(data: any): void {
    this.log(`Match created: ${data.match.matchId} with ${data.match.players.length} players`, 'info')
    this.eventManager.emit('pwa-webrtc:matchmaking-match-created', data)
  }

  private handleMatchmakingPerformanceUpdated(data: any): void {
    this.log(`Player performance updated: ${data.playerId} (${data.newSkillRating})`, 'debug')
    this.eventManager.emit('pwa-webrtc:matchmaking-performance-updated', data)
  }

  // State Sync Manager Event Handlers
  private handleStateSyncGameStateCreated(data: any): void {
    this.log(`Game state created: ${data.gameId}`, 'info')
    this.eventManager.emit('pwa-webrtc:state-sync-game-state-created', data)
  }

  private handleStateSyncPlayerActionAdded(data: any): void {
    this.log(`Player action added: ${data.playerId} - ${data.action.actionType}`, 'debug')
    this.eventManager.emit('pwa-webrtc:state-sync-player-action-added', data)
  }

  private handleStateSyncPetBehaviorAdded(data: any): void {
    this.log(`Pet behavior added: ${data.petId} - ${data.behavior.behaviorType}`, 'debug')
    this.eventManager.emit('pwa-webrtc:state-sync-pet-behavior-added', data)
  }

  private handleStateSyncStateSynchronized(data: any): void {
    this.log(`State synchronized: ${data.gameId}`, 'debug')
    this.eventManager.emit('pwa-webrtc:state-sync-state-synchronized', data)
  }

  private handleStateSyncConflictResolved(data: any): void {
    this.log(`Conflict resolved: ${data.conflictId}`, 'info')
    this.eventManager.emit('pwa-webrtc:state-sync-conflict-resolved', data)
  }

  // Latency Compensation Manager Event Handlers
  private handleLatencyCompensationLatencyMeasured(data: any): void {
    this.log(`Latency measured: ${data.measurement.oneWayLatency.toFixed(1)}ms (${data.measurement.quality})`, 'debug')
    this.eventManager.emit('pwa-webrtc:latency-compensation-latency-measured', data)
  }

  private handleLatencyCompensationPredictionGenerated(data: any): void {
    this.log(`Prediction generated for ${data.entityId}: ${data.prediction.confidence.toFixed(2)} confidence`, 'debug')
    this.eventManager.emit('pwa-webrtc:latency-compensation-prediction-generated', data)
  }

  private handleLatencyCompensationLagCompensationApplied(data: any): void {
    this.log(`Lag compensation applied for ${data.playerId}: ${data.actionType}`, 'debug')
    this.eventManager.emit('pwa-webrtc:latency-compensation-lag-compensation-applied', data)
  }

  private handleLatencyCompensationRollbackApplied(data: any): void {
    this.log(`Rollback applied for ${data.entityId} to ${data.targetTimestamp}`, 'debug')
    this.eventManager.emit('pwa-webrtc:latency-compensation-rollback-applied', data)
  }

  private handleLatencyCompensationQualityUpdated(data: any): void {
    this.log(`Adaptive quality updated: ${data.qualityUpdate.networkQuality}`, 'info')
    this.eventManager.emit('pwa-webrtc:latency-compensation-quality-updated', data)
  }

  // Anti-Cheat Manager Event Handlers
  private handleAntiCheatMovementValidated(data: any): void {
    this.log(`Movement validated for ${data.playerId}: ${data.isValid ? 'Valid' : 'Invalid'}`, 'debug')
    this.eventManager.emit('pwa-webrtc:anti-cheat-movement-validated', data)
  }

  private handleAntiCheatActionValidated(data: any): void {
    this.log(`Action validated for ${data.playerId}: ${data.isValid ? 'Valid' : 'Invalid'}`, 'debug')
    this.eventManager.emit('pwa-webrtc:anti-cheat-action-validated', data)
  }

  private handleAntiCheatCheatDetected(data: any): void {
    this.log(`Cheat detected: ${data.cheatDetection.cheatType} (${data.cheatDetection.severity}) for ${data.cheatDetection.playerId}`, 'warn')
    this.eventManager.emit('pwa-webrtc:anti-cheat-cheat-detected', data)
  }

  private handleAntiCheatPlayerKicked(data: any): void {
    this.log(`Player ${data.playerId} kicked: ${data.reason}`, 'warn')
    this.eventManager.emit('pwa-webrtc:anti-cheat-player-kicked', data)
  }

  private handleAntiCheatPlayerBanned(data: any): void {
    this.log(`Player ${data.playerId} banned: ${data.reason}`, 'error')
    this.eventManager.emit('pwa-webrtc:anti-cheat-player-banned', data)
  }

  // Connection Quality Event Handlers
  private handleConnectionQualityMeasured(data: any): void {
    this.log(`Connection quality measured: ${data.quality.level} (${data.quality.score}%)`, 'debug')
    this.eventManager.emit('pwa-webrtc:connection-quality-measured', data)
  }

  private handleFallbackModeChanged(data: any): void {
    this.log(`Fallback mode changed: ${data.previousMode} → ${data.newMode}`, 'info')
    this.eventManager.emit('pwa-webrtc:fallback-mode-changed', data)
  }

  private handleConnectionLost(): void {
    this.log('Connection lost - activating offline mode', 'warn')
    this.eventManager.emit('pwa-webrtc:connection-lost', {
      timestamp: Date.now()
    })
  }

  private handleConnectionRestored(): void {
    this.log('Connection restored - measuring quality', 'info')
    this.eventManager.emit('pwa-webrtc:connection-restored', {
      timestamp: Date.now()
    })
  }

  // Adaptive Sync Event Handlers
  private handleSyncRateAdjusted(data: any): void {
    this.log(`Sync rate adjusted: ${data.previousRate} → ${data.newRate}`, 'debug')
    this.eventManager.emit('pwa-webrtc:sync-rate-adjusted', data)
  }

  private handleEmergencyModeActivated(): void {
    this.log('Emergency mode activated - reducing sync rate', 'warn')
    this.eventManager.emit('pwa-webrtc:emergency-mode-activated', {
      timestamp: Date.now()
    })
  }

  private handleEmergencyModeDeactivated(): void {
    this.log('Emergency mode deactivated - restoring sync rate', 'info')
    this.eventManager.emit('pwa-webrtc:emergency-mode-deactivated', {
      timestamp: Date.now()
    })
  }

  // Fallback Mode Event Handlers
  private handleFallbackModeTransition(data: any): void {
    this.log(`Fallback mode transition: ${data.transition.from} → ${data.transition.to} (${data.transition.reason})`, 'info')
    this.eventManager.emit('pwa-webrtc:fallback-mode-transition', data)
  }

  private handleOfflineModeActivated(): void {
    this.log('Offline mode activated - disabling network features', 'warn')
    this.eventManager.emit('pwa-webrtc:offline-mode-activated', {
      timestamp: Date.now()
    })
  }

  private handleCriticalModeActivated(): void {
    this.log('Critical mode activated - enabling emergency features', 'warn')
    this.eventManager.emit('pwa-webrtc:critical-mode-activated', {
      timestamp: Date.now()
    })
  }

  private handleNormalModeActivated(): void {
    this.log('Normal mode activated - enabling all features', 'info')
    this.eventManager.emit('pwa-webrtc:normal-mode-activated', {
      timestamp: Date.now()
    })
  }

  // Cross-Device Sync Event Handlers
  private handleDeviceRegistered(device: DeviceInfo): void {
    this.log(`Device registered: ${device.deviceName} (${device.deviceId})`, 'info')
    this.eventManager.emit('pwa-webrtc:device-registered', {
      device,
      timestamp: Date.now()
    })
  }

  private handleDeviceActive(device: DeviceInfo): void {
    this.log(`Device became active: ${device.deviceName}`, 'info')
    this.eventManager.emit('pwa-webrtc:device-active', {
      device,
      timestamp: Date.now()
    })
  }

  private handleDeviceSynced(device: DeviceInfo): void {
    this.log(`Device synced: ${device.deviceName}`, 'info')
    this.eventManager.emit('pwa-webrtc:device-synced', {
      device,
      timestamp: Date.now()
    })
  }

  private handleProgressUpdated(progress: GameProgress): void {
    this.log('Progress updated - triggering cross-device sync', 'info')
    this.eventManager.emit('pwa-webrtc:progress-updated', {
      progress,
      timestamp: Date.now()
    })
  }

  private handleConflictsDetected(conflicts: SyncConflict[], device: DeviceInfo): void {
    this.log(`Conflicts detected for ${device.deviceName}: ${conflicts.length}`, 'warn')
    this.eventManager.emit('pwa-webrtc:conflicts-detected', {
      conflicts,
      device,
      timestamp: Date.now()
    })
  }

  private handleBackupCreated(backup: CloudBackup): void {
    this.log(`Backup created: ${backup.id}`, 'info')
    this.eventManager.emit('pwa-webrtc:backup-created', {
      backup,
      timestamp: Date.now()
    })
  }

  private handleConflictResolved(conflict: SyncConflict, resolution: string): void {
    this.log(`Conflict resolved: ${conflict.field} (${resolution})`, 'info')
    this.eventManager.emit('pwa-webrtc:conflict-resolved', {
      conflict,
      resolution,
      timestamp: Date.now()
    })
  }

  public destroy(): void {
    this.disconnect()
    this.webRTCManager.destroy()
    this.fallbackManager.destroy()
    this.offlineQueueManager.destroy()
    this.backgroundSyncManager.destroy()
    this.progressiveEnhancementManager.destroy()
    this.connectionManager.destroy()
    this.roomManager.destroy()
    this.positionSyncManager.destroy()
    this.chatManager.destroy()
    this.matchmakingManager.destroy()
    this.stateSyncManager.destroy()
    this.latencyCompensationManager.destroy()
    this.antiCheatManager.destroy()
    this.connectionQualityManager.destroy()
    this.adaptiveSyncManager.destroy()
    this.fallbackModeManager.destroy()
    this.deviceManager.destroy()
    this.progressSyncManager.destroy()
    this.cloudStorageManager.destroy()
    this.conflictResolutionManager.destroy()
    this.isInitialized = false
  }
}

