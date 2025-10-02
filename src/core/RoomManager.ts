import { EventManager } from './EventManager'

export interface RoomConfig {
  maxRooms: number
  maxPlayersPerRoom: number
  roomTimeout: number
  questTimeout: number
  enableAutoCleanup: boolean
  cleanupInterval: number
  enableLogging: boolean
  enableRoomPersistence: boolean
  roomStateSyncInterval: number
}

export interface QuestInstance {
  id: string
  questId: string
  questName: string
  questType: 'story' | 'side' | 'daily' | 'event' | 'raid'
  difficulty: 'easy' | 'normal' | 'hard' | 'expert' | 'legendary'
  maxPlayers: number
  minPlayers: number
  currentPlayers: number
  status: 'waiting' | 'active' | 'completed' | 'failed' | 'cancelled'
  createdAt: number
  startedAt?: number
  completedAt?: number
  timeLimit?: number
  objectives: QuestObjective[]
  rewards: QuestReward[]
  worldState: any
  settings: QuestSettings
}

export interface QuestObjective {
  id: string
  type: 'kill' | 'collect' | 'reach' | 'interact' | 'survive' | 'escort'
  description: string
  target: any
  progress: number
  maxProgress: number
  completed: boolean
  optional: boolean
}

export interface QuestReward {
  id: string
  type: 'xp' | 'coins' | 'items' | 'achievements' | 'unlocks'
  amount: number
  itemId?: string
  rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
}

export interface QuestSettings {
  allowSpectators: boolean
  enablePvP: boolean
  enableFriendlyFire: boolean
  respawnEnabled: boolean
  respawnTime: number
  difficultyScaling: boolean
  timeLimit: number
  maxDeaths: number
}

export interface PlayerRoomInfo {
  playerId: string
  playerName: string
  playerLevel: number
  playerClass: string
  joinTime: number
  isReady: boolean
  isLeader: boolean
  connectionId: string
  stats: PlayerStats
}

export interface PlayerStats {
  health: number
  maxHealth: number
  energy: number
  maxEnergy: number
  experience: number
  level: number
  kills: number
  deaths: number
  assists: number
}

export interface RoomState {
  roomId: string
  questInstance: QuestInstance
  players: Map<string, PlayerRoomInfo>
  spectators: Map<string, PlayerRoomInfo>
  gameState: any
  lastUpdate: number
  syncSequence: number
}

export interface RoomStats {
  totalRooms: number
  activeRooms: number
  completedRooms: number
  failedRooms: number
  totalPlayers: number
  averagePlayersPerRoom: number
  averageRoomDuration: number
  mostPopularQuest: string
  lastCleanupTime: number
}

export class RoomManager {
  private static instance: RoomManager
  private eventManager: EventManager
  private config: RoomConfig
  private rooms: Map<string, RoomState> = new Map()
  private playerRooms: Map<string, string> = new Map() // playerId -> roomId
  private stats: RoomStats
  private cleanupTimer: NodeJS.Timeout | null = null
  private syncTimer: NodeJS.Timeout | null = null
  private roomIdCounter: number = 0
  private isInitialized: boolean = false

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeRoomManager()
  }

  public static getInstance(eventManager?: EventManager): RoomManager {
    if (!RoomManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first RoomManager instantiation')
      }
      RoomManager.instance = new RoomManager(eventManager)
    }
    return RoomManager.instance
  }

  private getDefaultConfig(): RoomConfig {
    return {
      maxRooms: 100,
      maxPlayersPerRoom: 8,
      roomTimeout: 300000, // 5 minutes
      questTimeout: 1800000, // 30 minutes
      enableAutoCleanup: true,
      cleanupInterval: 60000, // 1 minute
      enableLogging: true,
      enableRoomPersistence: true,
      roomStateSyncInterval: 1000 // 1 second
    }
  }

  private getDefaultStats(): RoomStats {
    return {
      totalRooms: 0,
      activeRooms: 0,
      completedRooms: 0,
      failedRooms: 0,
      totalPlayers: 0,
      averagePlayersPerRoom: 0,
      averageRoomDuration: 0,
      mostPopularQuest: '',
      lastCleanupTime: 0
    }
  }

  private async initializeRoomManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startCleanupTimer()
      this.startSyncTimer()
      
      this.log('Room Manager initialized', 'info')
      
      this.eventManager.emit('room-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Room Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('room-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Player connection events
    this.eventManager.on('connection-manager:connected', (data) => {
      this.handlePlayerConnected(data)
    })

    this.eventManager.on('connection-manager:disconnected', (data) => {
      this.handlePlayerDisconnected(data)
    })

    // Game events
    this.eventManager.on('game:player:action', (data) => {
      this.handlePlayerAction(data)
    })

    this.eventManager.on('game:quest:completed', (data) => {
      this.handleQuestCompleted(data)
    })

    this.eventManager.on('game:quest:failed', (data) => {
      this.handleQuestFailed(data)
    })
  }

  public createRoom(questInstance: Omit<QuestInstance, 'id' | 'createdAt' | 'currentPlayers' | 'status'>): string {
    try {
      if (this.rooms.size >= this.config.maxRooms) {
        throw new Error('Maximum number of rooms reached')
      }

      const roomId = this.generateRoomId()
      const fullQuestInstance: QuestInstance = {
        ...questInstance,
        id: roomId,
        createdAt: Date.now(),
        currentPlayers: 0,
        status: 'waiting'
      }

      const roomState: RoomState = {
        roomId,
        questInstance: fullQuestInstance,
        players: new Map(),
        spectators: new Map(),
        gameState: this.getDefaultGameState(),
        lastUpdate: Date.now(),
        syncSequence: 0
      }

      this.rooms.set(roomId, roomState)
      this.stats.totalRooms++
      this.stats.activeRooms++

      this.log(`Room created: ${roomId} (${questInstance.questName})`, 'info')
      
      this.eventManager.emit('room-manager:room-created', {
        roomId,
        questInstance: fullQuestInstance,
        timestamp: Date.now()
      })

      return roomId
    } catch (error) {
      this.log(`Failed to create room: ${error}`, 'error')
      throw error
    }
  }

  public joinRoom(roomId: string, playerInfo: Omit<PlayerRoomInfo, 'joinTime' | 'isReady' | 'isLeader'>): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      if (room.questInstance.status !== 'waiting') {
        throw new Error('Room is not accepting new players')
      }

      if (room.players.size >= room.questInstance.maxPlayers) {
        throw new Error('Room is full')
      }

      if (room.players.has(playerInfo.playerId)) {
        throw new Error('Player already in room')
      }

      // Check if player is already in another room
      const currentRoomId = this.playerRooms.get(playerInfo.playerId)
      if (currentRoomId) {
        this.leaveRoom(currentRoomId, playerInfo.playerId)
      }

      const fullPlayerInfo: PlayerRoomInfo = {
        ...playerInfo,
        joinTime: Date.now(),
        isReady: false,
        isLeader: room.players.size === 0 // First player becomes leader
      }

      room.players.set(playerInfo.playerId, fullPlayerInfo)
      room.questInstance.currentPlayers = room.players.size
      this.playerRooms.set(playerInfo.playerId, roomId)
      room.lastUpdate = Date.now()

      this.stats.totalPlayers++

      this.log(`Player ${playerInfo.playerName} joined room ${roomId}`, 'info')
      
      this.eventManager.emit('room-manager:player-joined', {
        roomId,
        playerInfo: fullPlayerInfo,
        timestamp: Date.now()
      })

      // Check if room is ready to start
      this.checkRoomReady(roomId)

      return true
    } catch (error) {
      this.log(`Failed to join room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public leaveRoom(roomId: string, playerId: string): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      const playerInfo = room.players.get(playerId)
      if (!playerInfo) {
        throw new Error('Player not in room')
      }

      const wasLeader = playerInfo.isLeader
      room.players.delete(playerId)
      room.questInstance.currentPlayers = room.players.size
      this.playerRooms.delete(playerId)
      room.lastUpdate = Date.now()

      this.stats.totalPlayers--

      this.log(`Player ${playerInfo.playerName} left room ${roomId}`, 'info')
      
      this.eventManager.emit('room-manager:player-left', {
        roomId,
        playerId,
        playerInfo,
        timestamp: Date.now()
      })

      // If leader left, promote new leader
      if (wasLeader && room.players.size > 0) {
        this.promoteNewLeader(roomId)
      }

      // If room is empty, clean it up
      if (room.players.size === 0) {
        this.cleanupRoom(roomId)
      }

      return true
    } catch (error) {
      this.log(`Failed to leave room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public startRoom(roomId: string, leaderId: string): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      const leader = room.players.get(leaderId)
      if (!leader || !leader.isLeader) {
        throw new Error('Only the room leader can start the room')
      }

      if (room.questInstance.status !== 'waiting') {
        throw new Error('Room is not in waiting state')
      }

      if (room.players.size < room.questInstance.minPlayers) {
        throw new Error('Not enough players to start the room')
      }

      // Check if all players are ready
      for (const player of room.players.values()) {
        if (!player.isReady) {
          throw new Error('Not all players are ready')
        }
      }

      room.questInstance.status = 'active'
      room.questInstance.startedAt = Date.now()
      room.lastUpdate = Date.now()

      this.log(`Room ${roomId} started by ${leader.playerName}`, 'info')
      
      this.eventManager.emit('room-manager:room-started', {
        roomId,
        questInstance: room.questInstance,
        players: Array.from(room.players.values()),
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to start room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public completeRoom(roomId: string, success: boolean = true): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      if (room.questInstance.status !== 'active') {
        throw new Error('Room is not active')
      }

      room.questInstance.status = success ? 'completed' : 'failed'
      room.questInstance.completedAt = Date.now()
      room.lastUpdate = Date.now()

      if (success) {
        this.stats.completedRooms++
      } else {
        this.stats.failedRooms++
      }

      this.stats.activeRooms--

      this.log(`Room ${roomId} ${success ? 'completed' : 'failed'}`, 'info')
      
      this.eventManager.emit('room-manager:room-completed', {
        roomId,
        success,
        questInstance: room.questInstance,
        players: Array.from(room.players.values()),
        timestamp: Date.now()
      })

      // Schedule room cleanup
      setTimeout(() => {
        this.cleanupRoom(roomId)
      }, 30000) // Clean up after 30 seconds

      return true
    } catch (error) {
      this.log(`Failed to complete room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public setPlayerReady(roomId: string, playerId: string, ready: boolean): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      const player = room.players.get(playerId)
      if (!player) {
        throw new Error('Player not in room')
      }

      player.isReady = ready
      room.lastUpdate = Date.now()

      this.log(`Player ${player.playerName} ${ready ? 'ready' : 'not ready'} in room ${roomId}`, 'info')
      
      this.eventManager.emit('room-manager:player-ready', {
        roomId,
        playerId,
        ready,
        timestamp: Date.now()
      })

      // Check if room is ready to start
      this.checkRoomReady(roomId)

      return true
    } catch (error) {
      this.log(`Failed to set player ready in room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public updateRoomState(roomId: string, gameState: any): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      room.gameState = gameState
      room.lastUpdate = Date.now()
      room.syncSequence++

      this.eventManager.emit('room-manager:state-updated', {
        roomId,
        gameState,
        syncSequence: room.syncSequence,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update room state ${roomId}: ${error}`, 'error')
      return false
    }
  }

  public updatePlayerStats(roomId: string, playerId: string, stats: Partial<PlayerStats>): boolean {
    try {
      const room = this.rooms.get(roomId)
      if (!room) {
        throw new Error('Room not found')
      }

      const player = room.players.get(playerId)
      if (!player) {
        throw new Error('Player not in room')
      }

      player.stats = { ...player.stats, ...stats }
      room.lastUpdate = Date.now()

      this.eventManager.emit('room-manager:player-stats-updated', {
        roomId,
        playerId,
        stats: player.stats,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update player stats in room ${roomId}: ${error}`, 'error')
      return false
    }
  }

  private checkRoomReady(roomId: string): void {
    const room = this.rooms.get(roomId)
    if (!room || room.questInstance.status !== 'waiting') {
      return
    }

    const readyPlayers = Array.from(room.players.values()).filter(p => p.isReady).length
    const totalPlayers = room.players.size

    if (readyPlayers === totalPlayers && totalPlayers >= room.questInstance.minPlayers) {
      this.log(`Room ${roomId} is ready to start`, 'info')
      
      this.eventManager.emit('room-manager:room-ready', {
        roomId,
        readyPlayers,
        totalPlayers,
        timestamp: Date.now()
      })
    }
  }

  private promoteNewLeader(roomId: string): void {
    const room = this.rooms.get(roomId)
    if (!room || room.players.size === 0) {
      return
    }

    // Find the player who joined first (oldest join time)
    let newLeader: PlayerRoomInfo | null = null
    let oldestJoinTime = Date.now()

    for (const player of room.players.values()) {
      if (player.joinTime < oldestJoinTime) {
        oldestJoinTime = player.joinTime
        newLeader = player
      }
    }

    if (newLeader) {
      newLeader.isLeader = true
      room.lastUpdate = Date.now()

      this.log(`Player ${newLeader.playerName} promoted to leader in room ${roomId}`, 'info')
      
      this.eventManager.emit('room-manager:leader-promoted', {
        roomId,
        newLeaderId: newLeader.playerId,
        timestamp: Date.now()
      })
    }
  }

  private cleanupRoom(roomId: string): void {
    const room = this.rooms.get(roomId)
    if (!room) {
      return
    }

    // Remove all players from room tracking
    for (const playerId of room.players.keys()) {
      this.playerRooms.delete(playerId)
    }

    this.rooms.delete(roomId)
    this.stats.activeRooms--

    this.log(`Room ${roomId} cleaned up`, 'info')
    
    this.eventManager.emit('room-manager:room-cleaned', {
      roomId,
      timestamp: Date.now()
    })
  }

  private startCleanupTimer(): void {
    if (!this.config.enableAutoCleanup) {
      return
    }

    this.cleanupTimer = setInterval(() => {
      this.performCleanup()
    }, this.config.cleanupInterval)
  }

  private stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  private performCleanup(): void {
    const now = Date.now()
    const roomsToCleanup: string[] = []

    for (const [roomId, room] of this.rooms) {
      // Clean up empty rooms
      if (room.players.size === 0) {
        roomsToCleanup.push(roomId)
        continue
      }

      // Clean up timed out rooms
      if (room.questInstance.status === 'waiting' && now - room.questInstance.createdAt > this.config.roomTimeout) {
        roomsToCleanup.push(roomId)
        continue
      }

      // Clean up quest timeout
      if (room.questInstance.status === 'active' && room.questInstance.startedAt && 
          now - room.questInstance.startedAt > this.config.questTimeout) {
        this.completeRoom(roomId, false) // Fail the quest
        roomsToCleanup.push(roomId)
        continue
      }
    }

    // Clean up identified rooms
    roomsToCleanup.forEach(roomId => {
      this.cleanupRoom(roomId)
    })

    this.stats.lastCleanupTime = now

    if (roomsToCleanup.length > 0) {
      this.log(`Cleaned up ${roomsToCleanup.length} rooms`, 'info')
    }
  }

  private startSyncTimer(): void {
    this.syncTimer = setInterval(() => {
      this.syncRoomStates()
    }, this.config.roomStateSyncInterval)
  }

  private stopSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  private syncRoomStates(): void {
    for (const [roomId, room] of this.rooms) {
      if (room.questInstance.status === 'active') {
        this.eventManager.emit('room-manager:sync-room-state', {
          roomId,
          roomState: room,
          timestamp: Date.now()
        })
      }
    }
  }

  private handlePlayerConnected(data: any): void {
    this.log(`Player connected: ${data.connectionId}`, 'info')
  }

  private handlePlayerDisconnected(data: any): void {
    this.log(`Player disconnected: ${data.connectionId}`, 'info')
    
    // Find and remove player from any room
    for (const [playerId, roomId] of this.playerRooms) {
      const room = this.rooms.get(roomId)
      const player = room?.players.get(playerId)
      if (player?.connectionId === data.connectionId) {
        this.leaveRoom(roomId, playerId)
        break
      }
    }
  }

  private handlePlayerAction(data: any): void {
    const { playerId, action, data: actionData } = data
    
    const roomId = this.playerRooms.get(playerId)
    if (roomId) {
      this.eventManager.emit('room-manager:player-action', {
        roomId,
        playerId,
        action,
        data: actionData,
        timestamp: Date.now()
      })
    }
  }

  private handleQuestCompleted(data: any): void {
    const { questId, playerId } = data
    
    const roomId = this.playerRooms.get(playerId)
    if (roomId) {
      this.completeRoom(roomId, true)
    }
  }

  private handleQuestFailed(data: any): void {
    const { questId, playerId } = data
    
    const roomId = this.playerRooms.get(playerId)
    if (roomId) {
      this.completeRoom(roomId, false)
    }
  }

  private getDefaultGameState(): any {
    return {
      phase: 'waiting',
      objectives: [],
      events: [],
      environment: {},
      timeRemaining: 0
    }
  }

  private generateRoomId(): string {
    return `room_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  public getRoom(roomId: string): RoomState | undefined {
    return this.rooms.get(roomId)
  }

  public getAllRooms(): RoomState[] {
    return Array.from(this.rooms.values())
  }

  public getActiveRooms(): RoomState[] {
    return Array.from(this.rooms.values()).filter(room => 
      room.questInstance.status === 'active' || room.questInstance.status === 'waiting'
    )
  }

  public getPlayerRoom(playerId: string): string | undefined {
    return this.playerRooms.get(playerId)
  }

  public getRoomsByQuest(questId: string): RoomState[] {
    return Array.from(this.rooms.values()).filter(room => 
      room.questInstance.questId === questId
    )
  }

  public getStats(): RoomStats {
    // Calculate average players per room
    if (this.rooms.size > 0) {
      const totalPlayers = Array.from(this.rooms.values())
        .reduce((sum, room) => sum + room.players.size, 0)
      this.stats.averagePlayersPerRoom = totalPlayers / this.rooms.size
    }

    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<RoomConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart timers if intervals changed
    if (newConfig.cleanupInterval) {
      this.stopCleanupTimer()
      this.startCleanupTimer()
    }
    
    if (newConfig.roomStateSyncInterval) {
      this.stopSyncTimer()
      this.startSyncTimer()
    }
    
    this.log('Room configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[RoomManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopCleanupTimer()
    this.stopSyncTimer()
    
    // Clean up all rooms
    for (const roomId of this.rooms.keys()) {
      this.cleanupRoom(roomId)
    }
    
    this.rooms.clear()
    this.playerRooms.clear()
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Room Manager destroyed', 'info')
  }
}
