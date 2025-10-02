import { EventManager } from './EventManager'

export interface PlayerAction {
  playerId: string
  actionType: 'move' | 'attack' | 'interact' | 'use_item' | 'cast_spell' | 'emote'
  actionData: any
  timestamp: number
  sequenceNumber: number
  priority: number
  targetId?: string
  position?: { x: number, y: number, z: number }
  direction?: { x: number, y: number, z: number }
}

export interface PetBehavior {
  petId: string
  ownerId: string
  behaviorType: 'idle' | 'follow' | 'attack' | 'defend' | 'explore' | 'interact'
  behaviorData: any
  timestamp: number
  sequenceNumber: number
  priority: number
  targetId?: string
  position?: { x: number, y: number, z: number }
  animation?: string
  mood?: 'happy' | 'sad' | 'excited' | 'calm' | 'aggressive' | 'playful'
}

export interface GameState {
  gameId: string
  timestamp: number
  version: number
  players: Map<string, PlayerState>
  pets: Map<string, PetState>
  world: WorldState
  quest: QuestState
  environment: EnvironmentState
}

export interface PlayerState {
  playerId: string
  position: { x: number, y: number, z: number }
  rotation: { x: number, y: number, z: number }
  health: number
  mana: number
  stamina: number
  status: 'alive' | 'dead' | 'unconscious' | 'stunned'
  inventory: any[]
  equipment: any
  skills: any
  lastAction: PlayerAction | null
  animationState: string
  movementState: 'idle' | 'walking' | 'running' | 'jumping' | 'falling'
}

export interface PetState {
  petId: string
  ownerId: string
  position: { x: number, y: number, z: number }
  rotation: { x: number, y: number, z: number }
  health: number
  energy: number
  mood: 'happy' | 'sad' | 'excited' | 'calm' | 'aggressive' | 'playful'
  behavior: string
  animationState: string
  lastBehavior: PetBehavior | null
  stats: any
  abilities: any[]
}

export interface WorldState {
  worldId: string
  timeOfDay: number
  weather: 'sunny' | 'rainy' | 'stormy' | 'foggy' | 'snowy'
  temperature: number
  lighting: any
  objects: Map<string, any>
  npcs: Map<string, any>
  events: any[]
}

export interface QuestState {
  questId: string
  status: 'active' | 'completed' | 'failed' | 'paused'
  objectives: any[]
  progress: number
  rewards: any[]
  timeLimit?: number
}

export interface EnvironmentState {
  gravity: number
  physics: any
  collisions: any[]
  triggers: any[]
  effects: any[]
}

export interface StateSyncConfig {
  enablePlayerSync: boolean
  enablePetSync: boolean
  enableWorldSync: boolean
  enableQuestSync: boolean
  syncFrequency: number // milliseconds
  compressionEnabled: boolean
  deltaCompression: boolean
  conflictResolution: 'last_wins' | 'priority' | 'merge' | 'rollback'
  maxStateHistory: number
  stateValidation: boolean
  enableLogging: boolean
}

export interface StateSyncStats {
  totalSyncs: number
  successfulSyncs: number
  failedSyncs: number
  averageLatency: number
  compressionRatio: number
  conflictsResolved: number
  stateSize: number
  lastSyncTime: number
  activePlayers: number
  activePets: number
}

export interface StateConflict {
  conflictId: string
  entityId: string
  entityType: 'player' | 'pet' | 'world' | 'quest'
  conflictingStates: any[]
  resolution: 'pending' | 'resolved' | 'failed'
  timestamp: number
}

export class StateSyncManager {
  private static instance: StateSyncManager
  private eventManager: EventManager
  private config: StateSyncConfig
  private stats: StateSyncStats
  private isInitialized: boolean = false
  
  // State storage
  private gameStates: Map<string, GameState> = new Map()
  private stateHistory: Map<string, GameState[]> = new Map()
  private pendingActions: Map<string, PlayerAction[]> = new Map()
  private pendingBehaviors: Map<string, PetBehavior[]> = new Map()
  private conflicts: Map<string, StateConflict> = new Map()
  
  // Synchronization
  private syncTimer: NodeJS.Timeout | null = null
  private compressionEngine: StateCompressor
  private conflictResolver: ConflictResolver
  
  // Performance tracking
  private performanceMetrics: Map<string, any> = new Map()

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.compressionEngine = new StateCompressor()
    this.conflictResolver = new ConflictResolver()
    
    this.initializeStateSyncManager()
  }

  public static getInstance(eventManager?: EventManager): StateSyncManager {
    if (!StateSyncManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first StateSyncManager instantiation')
      }
      StateSyncManager.instance = new StateSyncManager(eventManager)
    }
    return StateSyncManager.instance
  }

  private getDefaultConfig(): StateSyncConfig {
    return {
      enablePlayerSync: true,
      enablePetSync: true,
      enableWorldSync: true,
      enableQuestSync: true,
      syncFrequency: 100, // 10 FPS
      compressionEnabled: true,
      deltaCompression: true,
      conflictResolution: 'priority',
      maxStateHistory: 100,
      stateValidation: true,
      enableLogging: true
    }
  }

  private getDefaultStats(): StateSyncStats {
    return {
      totalSyncs: 0,
      successfulSyncs: 0,
      failedSyncs: 0,
      averageLatency: 0,
      compressionRatio: 0,
      conflictsResolved: 0,
      stateSize: 0,
      lastSyncTime: 0,
      activePlayers: 0,
      activePets: 0
    }
  }

  private async initializeStateSyncManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startSyncTimer()
      
      this.log('State Sync Manager initialized', 'info')
      
      this.eventManager.emit('state-sync-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`State Sync Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('state-sync-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Game events
    this.eventManager.on('game:player:action', (data) => {
      this.handlePlayerAction(data)
    })

    this.eventManager.on('game:pet:behavior', (data) => {
      this.handlePetBehavior(data)
    })

    this.eventManager.on('game:state:change', (data) => {
      this.handleGameStateChange(data)
    })

    // Network events
    this.eventManager.on('network:state:received', (data) => {
      this.handleReceivedState(data)
    })

    this.eventManager.on('network:action:received', (data) => {
      this.handleReceivedAction(data)
    })
  }

  public createGameState(gameId: string): GameState {
    const gameState: GameState = {
      gameId,
      timestamp: Date.now(),
      version: 1,
      players: new Map(),
      pets: new Map(),
      world: {
        worldId: 'default',
        timeOfDay: 0,
        weather: 'sunny',
        temperature: 20,
        lighting: {},
        objects: new Map(),
        npcs: new Map(),
        events: []
      },
      quest: {
        questId: 'default',
        status: 'active',
        objectives: [],
        progress: 0,
        rewards: []
      },
      environment: {
        gravity: 9.81,
        physics: {},
        collisions: [],
        triggers: [],
        effects: []
      }
    }

    this.gameStates.set(gameId, gameState)
    this.stateHistory.set(gameId, [])
    
    this.log(`Game state created: ${gameId}`, 'info')
    
    this.eventManager.emit('state-sync-manager:game-state-created', {
      gameId,
      gameState,
      timestamp: Date.now()
    })

    return gameState
  }

  public addPlayerAction(playerId: string, action: PlayerAction): boolean {
    try {
      if (!this.pendingActions.has(playerId)) {
        this.pendingActions.set(playerId, [])
      }

      const actions = this.pendingActions.get(playerId)!
      actions.push(action)
      
      // Limit action queue size
      if (actions.length > 50) {
        actions.shift()
      }

      this.log(`Player action added: ${playerId} - ${action.actionType}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:player-action-added', {
        playerId,
        action,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to add player action: ${error}`, 'error')
      return false
    }
  }

  public addPetBehavior(petId: string, behavior: PetBehavior): boolean {
    try {
      if (!this.pendingBehaviors.has(petId)) {
        this.pendingBehaviors.set(petId, [])
      }

      const behaviors = this.pendingBehaviors.get(petId)!
      behaviors.push(behavior)
      
      // Limit behavior queue size
      if (behaviors.length > 50) {
        behaviors.shift()
      }

      this.log(`Pet behavior added: ${petId} - ${behavior.behaviorType}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:pet-behavior-added', {
        petId,
        behavior,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to add pet behavior: ${error}`, 'error')
      return false
    }
  }

  public updatePlayerState(gameId: string, playerId: string, playerState: PlayerState): boolean {
    try {
      const gameState = this.gameStates.get(gameId)
      if (!gameState) {
        this.log(`Game state not found: ${gameId}`, 'warn')
        return false
      }

      gameState.players.set(playerId, playerState)
      gameState.timestamp = Date.now()
      gameState.version++

      this.log(`Player state updated: ${playerId}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:player-state-updated', {
        gameId,
        playerId,
        playerState,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update player state: ${error}`, 'error')
      return false
    }
  }

  public updatePetState(gameId: string, petId: string, petState: PetState): boolean {
    try {
      const gameState = this.gameStates.get(gameId)
      if (!gameState) {
        this.log(`Game state not found: ${gameId}`, 'warn')
        return false
      }

      gameState.pets.set(petId, petState)
      gameState.timestamp = Date.now()
      gameState.version++

      this.log(`Pet state updated: ${petId}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:pet-state-updated', {
        gameId,
        petId,
        petState,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update pet state: ${error}`, 'error')
      return false
    }
  }

  public updateWorldState(gameId: string, worldState: Partial<WorldState>): boolean {
    try {
      const gameState = this.gameStates.get(gameId)
      if (!gameState) {
        this.log(`Game state not found: ${gameId}`, 'warn')
        return false
      }

      gameState.world = { ...gameState.world, ...worldState }
      gameState.timestamp = Date.now()
      gameState.version++

      this.log(`World state updated: ${gameId}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:world-state-updated', {
        gameId,
        worldState: gameState.world,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update world state: ${error}`, 'error')
      return false
    }
  }

  public updateQuestState(gameId: string, questState: Partial<QuestState>): boolean {
    try {
      const gameState = this.gameStates.get(gameId)
      if (!gameState) {
        this.log(`Game state not found: ${gameId}`, 'warn')
        return false
      }

      gameState.quest = { ...gameState.quest, ...questState }
      gameState.timestamp = Date.now()
      gameState.version++

      this.log(`Quest state updated: ${gameId}`, 'debug')
      
      this.eventManager.emit('state-sync-manager:quest-state-updated', {
        gameId,
        questState: gameState.quest,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to update quest state: ${error}`, 'error')
      return false
    }
  }

  public synchronizeState(gameId: string): boolean {
    try {
      const gameState = this.gameStates.get(gameId)
      if (!gameState) {
        return false
      }

      // Process pending actions
      this.processPendingActions(gameId)
      
      // Process pending behaviors
      this.processPendingBehaviors(gameId)
      
      // Compress state if enabled
      let stateToSync = gameState
      if (this.config.compressionEnabled) {
        stateToSync = this.compressionEngine.compressState(gameState)
      }

      // Add to history
      this.addToHistory(gameId, gameState)

      // Emit sync event
      this.eventManager.emit('state-sync-manager:state-synchronized', {
        gameId,
        gameState: stateToSync,
        timestamp: Date.now()
      })

      // Update stats
      this.stats.totalSyncs++
      this.stats.successfulSyncs++
      this.stats.lastSyncTime = Date.now()
      this.stats.stateSize = this.calculateStateSize(stateToSync)

      this.log(`State synchronized: ${gameId}`, 'debug')
      return true
    } catch (error) {
      this.log(`Failed to synchronize state: ${error}`, 'error')
      this.stats.failedSyncs++
      return false
    }
  }

  private processPendingActions(gameId: string): void {
    const gameState = this.gameStates.get(gameId)
    if (!gameState) return

    for (const [playerId, actions] of this.pendingActions) {
      for (const action of actions) {
        const playerState = gameState.players.get(playerId)
        if (playerState) {
          this.applyPlayerAction(playerState, action)
          playerState.lastAction = action
        }
      }
      // Clear processed actions
      this.pendingActions.set(playerId, [])
    }
  }

  private processPendingBehaviors(gameId: string): void {
    const gameState = this.gameStates.get(gameId)
    if (!gameState) return

    for (const [petId, behaviors] of this.pendingBehaviors) {
      for (const behavior of behaviors) {
        const petState = gameState.pets.get(petId)
        if (petState) {
          this.applyPetBehavior(petState, behavior)
          petState.lastBehavior = behavior
        }
      }
      // Clear processed behaviors
      this.pendingBehaviors.set(petId, [])
    }
  }

  private applyPlayerAction(playerState: PlayerState, action: PlayerAction): void {
    switch (action.actionType) {
      case 'move':
        if (action.position) {
          playerState.position = action.position
        }
        if (action.direction) {
          playerState.rotation = action.direction
        }
        playerState.movementState = 'walking'
        break
      case 'attack':
        playerState.animationState = 'attacking'
        break
      case 'interact':
        playerState.animationState = 'interacting'
        break
      case 'use_item':
        playerState.animationState = 'using_item'
        break
      case 'cast_spell':
        playerState.animationState = 'casting'
        playerState.mana -= 10 // Example mana cost
        break
      case 'emote':
        playerState.animationState = 'emoting'
        break
    }
  }

  private applyPetBehavior(petState: PetState, behavior: PetBehavior): void {
    switch (behavior.behaviorType) {
      case 'idle':
        petState.behavior = 'idle'
        petState.animationState = 'idle'
        break
      case 'follow':
        petState.behavior = 'following'
        petState.animationState = 'walking'
        break
      case 'attack':
        petState.behavior = 'attacking'
        petState.animationState = 'attacking'
        petState.mood = 'aggressive'
        break
      case 'defend':
        petState.behavior = 'defending'
        petState.animationState = 'defending'
        petState.mood = 'aggressive'
        break
      case 'explore':
        petState.behavior = 'exploring'
        petState.animationState = 'walking'
        petState.mood = 'excited'
        break
      case 'interact':
        petState.behavior = 'interacting'
        petState.animationState = 'interacting'
        petState.mood = 'playful'
        break
    }

    if (behavior.position) {
      petState.position = behavior.position
    }
    if (behavior.mood) {
      petState.mood = behavior.mood
    }
  }

  private addToHistory(gameId: string, gameState: GameState): void {
    const history = this.stateHistory.get(gameId) || []
    history.push({ ...gameState })
    
    // Limit history size
    if (history.length > this.config.maxStateHistory) {
      history.shift()
    }
    
    this.stateHistory.set(gameId, history)
  }

  private calculateStateSize(gameState: GameState): number {
    return JSON.stringify(gameState).length
  }

  public resolveConflict(conflictId: string, resolution: any): boolean {
    try {
      const conflict = this.conflicts.get(conflictId)
      if (!conflict) {
        return false
      }

      const resolved = this.conflictResolver.resolveConflict(conflict, resolution, this.config)
      if (resolved) {
        conflict.resolution = 'resolved'
        this.stats.conflictsResolved++
        
        this.log(`Conflict resolved: ${conflictId}`, 'info')
        
        this.eventManager.emit('state-sync-manager:conflict-resolved', {
          conflictId,
          resolution,
          timestamp: Date.now()
        })
      }

      return resolved
    } catch (error) {
      this.log(`Failed to resolve conflict: ${error}`, 'error')
      return false
    }
  }

  private handlePlayerAction(data: any): void {
    const { playerId, action } = data
    this.addPlayerAction(playerId, action)
  }

  private handlePetBehavior(data: any): void {
    const { petId, behavior } = data
    this.addPetBehavior(petId, behavior)
  }

  private handleGameStateChange(data: any): void {
    const { gameId, changes } = data
    // Process game state changes
    this.log(`Game state changed: ${gameId}`, 'debug')
  }

  private handleReceivedState(data: any): void {
    const { gameId, gameState } = data
    // Handle received state from network
    this.log(`Received state: ${gameId}`, 'debug')
  }

  private handleReceivedAction(data: any): void {
    const { playerId, action } = data
    this.addPlayerAction(playerId, action)
  }

  private startSyncTimer(): void {
    this.syncTimer = setInterval(() => {
      for (const gameId of this.gameStates.keys()) {
        this.synchronizeState(gameId)
      }
    }, this.config.syncFrequency)
  }

  private stopSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  public getGameState(gameId: string): GameState | undefined {
    return this.gameStates.get(gameId)
  }

  public getAllGameStates(): GameState[] {
    return Array.from(this.gameStates.values())
  }

  public getStateHistory(gameId: string): GameState[] {
    return this.stateHistory.get(gameId) || []
  }

  public getPendingActions(playerId: string): PlayerAction[] {
    return this.pendingActions.get(playerId) || []
  }

  public getPendingBehaviors(petId: string): PetBehavior[] {
    return this.pendingBehaviors.get(petId) || []
  }

  public getConflicts(): StateConflict[] {
    return Array.from(this.conflicts.values())
  }

  public getStats(): StateSyncStats {
    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<StateSyncConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart sync timer if frequency changed
    if (newConfig.syncFrequency) {
      this.stopSyncTimer()
      this.startSyncTimer()
    }
    
    this.log('State sync configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[StateSyncManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopSyncTimer()
    
    this.gameStates.clear()
    this.stateHistory.clear()
    this.pendingActions.clear()
    this.pendingBehaviors.clear()
    this.conflicts.clear()
    this.performanceMetrics.clear()
    
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('State Sync Manager destroyed', 'info')
  }
}

// Supporting Classes
class StateCompressor {
  compressState(gameState: GameState): GameState {
    // Simple compression by removing unnecessary data
    const compressed = { ...gameState }
    
    // Remove empty maps
    if (compressed.players.size === 0) {
      compressed.players = new Map()
    }
    if (compressed.pets.size === 0) {
      compressed.pets = new Map()
    }
    
    return compressed
  }

  decompressState(compressedState: GameState): GameState {
    // Decompress state
    return { ...compressedState }
  }
}

class ConflictResolver {
  resolveConflict(conflict: StateConflict, resolution: any, config: StateSyncConfig): boolean {
    try {
      switch (config.conflictResolution) {
        case 'last_wins':
          return this.resolveLastWins(conflict, resolution)
        case 'priority':
          return this.resolvePriority(conflict, resolution)
        case 'merge':
          return this.resolveMerge(conflict, resolution)
        case 'rollback':
          return this.resolveRollback(conflict, resolution)
        default:
          return false
      }
    } catch (error) {
      console.error('Conflict resolution failed:', error)
      return false
    }
  }

  private resolveLastWins(conflict: StateConflict, resolution: any): boolean {
    // Last update wins
    return true
  }

  private resolvePriority(conflict: StateConflict, resolution: any): boolean {
    // Priority-based resolution
    return true
  }

  private resolveMerge(conflict: StateConflict, resolution: any): boolean {
    // Merge conflicting states
    return true
  }

  private resolveRollback(conflict: StateConflict, resolution: any): boolean {
    // Rollback to previous state
    return true
  }
}
