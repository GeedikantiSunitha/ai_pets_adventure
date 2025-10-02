import { EventManager } from './EventManager'

export interface Position {
  x: number
  y: number
  z: number
}

export interface Rotation {
  x: number
  y: number
  z: number
}

export interface Velocity {
  x: number
  y: number
  z: number
}

export interface PlayerPositionData {
  playerId: string
  position: Position
  rotation: Rotation
  velocity: Velocity
  timestamp: number
  sequence: number
  isMoving: boolean
  animationState: string
}

export interface PetPositionData {
  petId: string
  ownerId: string
  position: Position
  rotation: Rotation
  velocity: Velocity
  timestamp: number
  sequence: number
  isFollowing: boolean
  animationState: string
  behaviorState: string
}

export interface PositionSyncConfig {
  syncInterval: number
  maxSyncDistance: number
  interpolationEnabled: boolean
  predictionEnabled: boolean
  compressionEnabled: boolean
  deltaCompression: boolean
  enableLogging: boolean
  maxPlayers: number
  maxPetsPerPlayer: number
  positionThreshold: number
  rotationThreshold: number
  velocityThreshold: number
}

export interface InterpolationConfig {
  enabled: boolean
  duration: number
  easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out'
  extrapolation: boolean
  maxExtrapolationTime: number
}

export interface PredictionConfig {
  enabled: boolean
  predictionTime: number
  smoothingFactor: number
  correctionThreshold: number
  maxCorrectionDistance: number
}

export interface PositionStats {
  totalSyncs: number
  successfulSyncs: number
  failedSyncs: number
  averageLatency: number
  packetsPerSecond: number
  bytesPerSecond: number
  interpolationCount: number
  predictionCount: number
  correctionCount: number
  lastSyncTime: number
}

export interface PositionSnapshot {
  timestamp: number
  players: Map<string, PlayerPositionData>
  pets: Map<string, PetPositionData>
  sequence: number
}

export class PositionSyncManager {
  private static instance: PositionSyncManager
  private eventManager: EventManager
  private config: PositionSyncConfig
  private interpolationConfig: InterpolationConfig
  private predictionConfig: PredictionConfig
  private stats: PositionStats
  private isInitialized: boolean = false
  
  // Position tracking
  private playerPositions: Map<string, PlayerPositionData> = new Map()
  private petPositions: Map<string, PetPositionData> = new Map()
  private positionHistory: PositionSnapshot[] = []
  private lastSyncTime: number = 0
  private syncSequence: number = 0
  
  // Interpolation and prediction
  private interpolationTargets: Map<string, { target: Position, startTime: number, duration: number }> = new Map()
  private predictionTargets: Map<string, { predicted: Position, confidence: number, timestamp: number }> = new Map()
  
  // Sync timers
  private syncTimer: NodeJS.Timeout | null = null
  private interpolationTimer: NodeJS.Timeout | null = null
  private predictionTimer: NodeJS.Timeout | null = null
  
  // Logging tracking
  private lastLoggedPlayerCount: number = 0
  private lastLoggedPetCount: number = 0

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.interpolationConfig = this.getDefaultInterpolationConfig()
    this.predictionConfig = this.getDefaultPredictionConfig()
    this.stats = this.getDefaultStats()
    
    this.initializePositionSyncManager()
  }

  public static getInstance(eventManager?: EventManager): PositionSyncManager {
    if (!PositionSyncManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first PositionSyncManager instantiation')
      }
      PositionSyncManager.instance = new PositionSyncManager(eventManager)
    }
    return PositionSyncManager.instance
  }

  private getDefaultConfig(): PositionSyncConfig {
    return {
      syncInterval: 50, // 20 FPS
      maxSyncDistance: 1000,
      interpolationEnabled: true,
      predictionEnabled: true,
      compressionEnabled: true,
      deltaCompression: true,
      enableLogging: true,
      maxPlayers: 8,
      maxPetsPerPlayer: 3,
      positionThreshold: 0.1,
      rotationThreshold: 0.05,
      velocityThreshold: 0.01
    }
  }

  private getDefaultInterpolationConfig(): InterpolationConfig {
    return {
      enabled: true,
      duration: 100, // 100ms interpolation
      easing: 'ease-out',
      extrapolation: true,
      maxExtrapolationTime: 200
    }
  }

  private getDefaultPredictionConfig(): PredictionConfig {
    return {
      enabled: true,
      predictionTime: 50, // 50ms prediction
      smoothingFactor: 0.1,
      correctionThreshold: 1.0,
      maxCorrectionDistance: 5.0
    }
  }

  private getDefaultStats(): PositionStats {
    return {
      totalSyncs: 0,
      successfulSyncs: 0,
      failedSyncs: 0,
      averageLatency: 0,
      packetsPerSecond: 0,
      bytesPerSecond: 0,
      interpolationCount: 0,
      predictionCount: 0,
      correctionCount: 0,
      lastSyncTime: 0
    }
  }

  private async initializePositionSyncManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startSyncTimer()
      this.startInterpolationTimer()
      this.startPredictionTimer()
      
      this.log('Position Sync Manager initialized', 'info')
      
      this.eventManager.emit('position-sync:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Position Sync Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('position-sync:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Game engine events
    this.eventManager.on('game:player:position-changed', (data) => {
      this.handlePlayerPositionChanged(data)
    })

    this.eventManager.on('game:pet:position-changed', (data) => {
      this.handlePetPositionChanged(data)
    })

    this.eventManager.on('game:player:animation-changed', (data) => {
      this.handlePlayerAnimationChanged(data)
    })

    this.eventManager.on('game:pet:animation-changed', (data) => {
      this.handlePetAnimationChanged(data)
    })

    // Network events
    this.eventManager.on('webrtc:data:received', (data) => {
      this.handleNetworkDataReceived(data)
    })

    this.eventManager.on('websocket-fallback:message:received', (data) => {
      this.handleNetworkDataReceived(data)
    })
  }

  public updatePlayerPosition(playerId: string, position: Position, rotation: Rotation, velocity: Velocity, animationState: string = 'idle'): void {
    try {
      const now = Date.now()
      const isMoving = this.calculateIsMoving(velocity)
      
      const positionData: PlayerPositionData = {
        playerId,
        position: { ...position },
        rotation: { ...rotation },
        velocity: { ...velocity },
        timestamp: now,
        sequence: this.syncSequence++,
        isMoving,
        animationState
      }

      // Check if position changed significantly
      const lastPosition = this.playerPositions.get(playerId)
      if (lastPosition && !this.hasSignificantChange(lastPosition, positionData)) {
        return // Skip sync if change is too small
      }

      this.playerPositions.set(playerId, positionData)

      // Emit local position update
      this.eventManager.emit('position-sync:player-position-updated', {
        playerId,
        positionData,
        timestamp: now
      })

      this.log(`Player ${playerId} position updated: (${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)})`, 'debug')
    } catch (error) {
      this.log(`Failed to update player position: ${error}`, 'error')
    }
  }

  public updatePetPosition(petId: string, ownerId: string, position: Position, rotation: Rotation, velocity: Velocity, animationState: string = 'idle', behaviorState: string = 'following'): void {
    try {
      const now = Date.now()
      const isFollowing = behaviorState === 'following'
      
      const positionData: PetPositionData = {
        petId,
        ownerId,
        position: { ...position },
        rotation: { ...rotation },
        velocity: { ...velocity },
        timestamp: now,
        sequence: this.syncSequence++,
        isFollowing,
        animationState,
        behaviorState
      }

      // Check if position changed significantly
      const lastPosition = this.petPositions.get(petId)
      if (lastPosition && !this.hasSignificantChange(lastPosition, positionData)) {
        return // Skip sync if change is too small
      }

      this.petPositions.set(petId, positionData)

      // Emit local position update
      this.eventManager.emit('position-sync:pet-position-updated', {
        petId,
        ownerId,
        positionData,
        timestamp: now
      })

      this.log(`Pet ${petId} position updated: (${position.x.toFixed(2)}, ${position.y.toFixed(2)}, ${position.z.toFixed(2)})`, 'debug')
    } catch (error) {
      this.log(`Failed to update pet position: ${error}`, 'error')
    }
  }

  public syncPositions(): void {
    try {
      const now = Date.now()
      
      // Create position snapshot
      const snapshot: PositionSnapshot = {
        timestamp: now,
        players: new Map(this.playerPositions),
        pets: new Map(this.petPositions),
        sequence: this.syncSequence
      }

      // Add to history
      this.positionHistory.push(snapshot)
      if (this.positionHistory.length > 10) {
        this.positionHistory.shift() // Keep only last 10 snapshots
      }

      // Compress data if enabled
      const syncData = this.config.compressionEnabled ? 
        this.compressPositionData(snapshot) : snapshot

      // Emit sync event
      this.eventManager.emit('position-sync:positions-synced', {
        snapshot: syncData,
        timestamp: now
      })

      this.stats.totalSyncs++
      this.stats.successfulSyncs++
      this.stats.lastSyncTime = now
      this.lastSyncTime = now

      // Only log when there are players/pets or when counts change
      const currentPlayerCount = this.playerPositions.size
      const currentPetCount = this.petPositions.size
      
      if (currentPlayerCount > 0 || currentPetCount > 0 || 
          currentPlayerCount !== this.lastLoggedPlayerCount || 
          currentPetCount !== this.lastLoggedPetCount) {
        this.log(`Positions synced: ${currentPlayerCount} players, ${currentPetCount} pets`, 'debug')
        this.lastLoggedPlayerCount = currentPlayerCount
        this.lastLoggedPetCount = currentPetCount
      }
    } catch (error) {
      this.log(`Failed to sync positions: ${error}`, 'error')
      this.stats.failedSyncs++
    }
  }

  public interpolatePosition(entityId: string, targetPosition: Position, duration?: number): void {
    if (!this.interpolationConfig.enabled) {
      return
    }

    try {
      const now = Date.now()
      const interpolDuration = duration || this.interpolationConfig.duration
      
      this.interpolationTargets.set(entityId, {
        target: { ...targetPosition },
        startTime: now,
        duration: interpolDuration
      })

      this.stats.interpolationCount++
      this.log(`Started interpolation for ${entityId}`, 'debug')
    } catch (error) {
      this.log(`Failed to start interpolation: ${error}`, 'error')
    }
  }

  public predictPosition(entityId: string, currentPosition: Position, velocity: Velocity): Position {
    if (!this.predictionConfig.enabled) {
      return currentPosition
    }

    try {
      const predictionTime = this.predictionConfig.predictionTime / 1000 // Convert to seconds
      const predicted: Position = {
        x: currentPosition.x + velocity.x * predictionTime,
        y: currentPosition.y + velocity.y * predictionTime,
        z: currentPosition.z + velocity.z * predictionTime
      }

      this.predictionTargets.set(entityId, {
        predicted: { ...predicted },
        confidence: this.calculatePredictionConfidence(velocity),
        timestamp: Date.now()
      })

      this.stats.predictionCount++
      return predicted
    } catch (error) {
      this.log(`Failed to predict position: ${error}`, 'error')
      return currentPosition
    }
  }

  public correctPosition(entityId: string, actualPosition: Position, predictedPosition: Position): void {
    try {
      const distance = this.calculateDistance(actualPosition, predictedPosition)
      
      if (distance > this.predictionConfig.correctionThreshold) {
        // Apply correction
        this.interpolatePosition(entityId, actualPosition, 50) // Quick correction
        
        this.stats.correctionCount++
        this.log(`Position corrected for ${entityId}: distance ${distance.toFixed(2)}`, 'debug')
        
        this.eventManager.emit('position-sync:position-corrected', {
          entityId,
          actualPosition,
          predictedPosition,
          distance,
          timestamp: Date.now()
        })
      }
    } catch (error) {
      this.log(`Failed to correct position: ${error}`, 'error')
    }
  }

  private handlePlayerPositionChanged(data: any): void {
    const { playerId, position, rotation, velocity, animationState } = data
    this.updatePlayerPosition(playerId, position, rotation, velocity, animationState)
  }

  private handlePetPositionChanged(data: any): void {
    const { petId, ownerId, position, rotation, velocity, animationState, behaviorState } = data
    this.updatePetPosition(petId, ownerId, position, rotation, velocity, animationState, behaviorState)
  }

  private handlePlayerAnimationChanged(data: any): void {
    const { playerId, animationState } = data
    const positionData = this.playerPositions.get(playerId)
    if (positionData) {
      positionData.animationState = animationState
      this.playerPositions.set(playerId, positionData)
    }
  }

  private handlePetAnimationChanged(data: any): void {
    const { petId, animationState } = data
    const positionData = this.petPositions.get(petId)
    if (positionData) {
      positionData.animationState = animationState
      this.petPositions.set(petId, positionData)
    }
  }

  private handleNetworkDataReceived(data: any): void {
    try {
      if (data.type === 'position-sync') {
        this.processReceivedPositions(data.payload)
      }
    } catch (error) {
      this.log(`Failed to process network data: ${error}`, 'error')
    }
  }

  private processReceivedPositions(snapshot: PositionSnapshot): void {
    try {
      // Process player positions
      for (const [playerId, positionData] of snapshot.players) {
        const localPosition = this.playerPositions.get(playerId)
        if (localPosition) {
          // Apply interpolation or prediction
          if (this.interpolationConfig.enabled) {
            this.interpolatePosition(playerId, positionData.position)
          }
          
          if (this.predictionConfig.enabled) {
            const predicted = this.predictPosition(playerId, positionData.position, positionData.velocity)
            this.correctPosition(playerId, positionData.position, predicted)
          }
        }
        
        // Update local position data
        this.playerPositions.set(playerId, positionData)
      }

      // Process pet positions
      for (const [petId, positionData] of snapshot.pets) {
        const localPosition = this.petPositions.get(petId)
        if (localPosition) {
          // Apply interpolation or prediction
          if (this.interpolationConfig.enabled) {
            this.interpolatePosition(petId, positionData.position)
          }
          
          if (this.predictionConfig.enabled) {
            const predicted = this.predictPosition(petId, positionData.position, positionData.velocity)
            this.correctPosition(petId, positionData.position, predicted)
          }
        }
        
        // Update local position data
        this.petPositions.set(petId, positionData)
      }

      this.eventManager.emit('position-sync:positions-received', {
        snapshot,
        timestamp: Date.now()
      })
    } catch (error) {
      this.log(`Failed to process received positions: ${error}`, 'error')
    }
  }

  private startSyncTimer(): void {
    this.syncTimer = setInterval(() => {
      this.syncPositions()
    }, this.config.syncInterval)
  }

  private stopSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  private startInterpolationTimer(): void {
    if (!this.interpolationConfig.enabled) {
      return
    }

    this.interpolationTimer = setInterval(() => {
      this.updateInterpolations()
    }, 16) // 60 FPS
  }

  private stopInterpolationTimer(): void {
    if (this.interpolationTimer) {
      clearInterval(this.interpolationTimer)
      this.interpolationTimer = null
    }
  }

  private startPredictionTimer(): void {
    if (!this.predictionConfig.enabled) {
      return
    }

    this.predictionTimer = setInterval(() => {
      this.updatePredictions()
    }, 16) // 60 FPS
  }

  private stopPredictionTimer(): void {
    if (this.predictionTimer) {
      clearInterval(this.predictionTimer)
      this.predictionTimer = null
    }
  }

  private updateInterpolations(): void {
    const now = Date.now()
    
    for (const [entityId, interpolation] of this.interpolationTargets) {
      const elapsed = now - interpolation.startTime
      const progress = Math.min(elapsed / interpolation.duration, 1)
      
      if (progress >= 1) {
        this.interpolationTargets.delete(entityId)
        continue
      }

      // Apply easing
      const easedProgress = this.applyEasing(progress, this.interpolationConfig.easing)
      
      // Emit interpolation update
      this.eventManager.emit('position-sync:interpolation-update', {
        entityId,
        progress: easedProgress,
        target: interpolation.target,
        timestamp: now
      })
    }
  }

  private updatePredictions(): void {
    const now = Date.now()
    
    for (const [entityId, prediction] of this.predictionTargets) {
      const age = now - prediction.timestamp
      
      if (age > this.predictionConfig.maxCorrectionDistance) {
        this.predictionTargets.delete(entityId)
        continue
      }

      // Emit prediction update
      this.eventManager.emit('position-sync:prediction-update', {
        entityId,
        predicted: prediction.predicted,
        confidence: prediction.confidence,
        timestamp: now
      })
    }
  }

  private calculateIsMoving(velocity: Velocity): boolean {
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z)
    return speed > this.config.velocityThreshold
  }

  private hasSignificantChange(oldData: PlayerPositionData | PetPositionData, newData: PlayerPositionData | PetPositionData): boolean {
    const positionDiff = this.calculateDistance(oldData.position, newData.position)
    const rotationDiff = this.calculateRotationDifference(oldData.rotation, newData.rotation)
    
    return positionDiff > this.config.positionThreshold || rotationDiff > this.config.rotationThreshold
  }

  private calculateDistance(pos1: Position, pos2: Position): number {
    const dx = pos2.x - pos1.x
    const dy = pos2.y - pos1.y
    const dz = pos2.z - pos1.z
    return Math.sqrt(dx * dx + dy * dy + dz * dz)
  }

  private calculateRotationDifference(rot1: Rotation, rot2: Rotation): number {
    const dx = rot2.x - rot1.x
    const dy = rot2.y - rot1.y
    const dz = rot2.z - rot1.z
    return Math.sqrt(dx * dx + dy * dy + dz * dz)
  }

  private calculatePredictionConfidence(velocity: Velocity): number {
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z)
    return Math.min(speed / 10, 1) // Higher speed = lower confidence
  }

  private applyEasing(progress: number, easing: string): number {
    switch (easing) {
      case 'linear':
        return progress
      case 'ease-in':
        return progress * progress
      case 'ease-out':
        return 1 - (1 - progress) * (1 - progress)
      case 'ease-in-out':
        return progress < 0.5 ? 2 * progress * progress : 1 - 2 * (1 - progress) * (1 - progress)
      default:
        return progress
    }
  }

  private compressPositionData(snapshot: PositionSnapshot): any {
    // Simple compression - remove unnecessary precision
    const compressed = {
      timestamp: snapshot.timestamp,
      sequence: snapshot.sequence,
      players: Array.from(snapshot.players.entries()).map(([id, data]) => ({
        id,
        p: [Math.round(data.position.x * 100) / 100, Math.round(data.position.y * 100) / 100, Math.round(data.position.z * 100) / 100],
        r: [Math.round(data.rotation.x * 100) / 100, Math.round(data.rotation.y * 100) / 100, Math.round(data.rotation.z * 100) / 100],
        v: [Math.round(data.velocity.x * 100) / 100, Math.round(data.velocity.y * 100) / 100, Math.round(data.velocity.z * 100) / 100],
        t: data.timestamp,
        s: data.sequence,
        m: data.isMoving,
        a: data.animationState
      })),
      pets: Array.from(snapshot.pets.entries()).map(([id, data]) => ({
        id,
        o: data.ownerId,
        p: [Math.round(data.position.x * 100) / 100, Math.round(data.position.y * 100) / 100, Math.round(data.position.z * 100) / 100],
        r: [Math.round(data.rotation.x * 100) / 100, Math.round(data.rotation.y * 100) / 100, Math.round(data.rotation.z * 100) / 100],
        v: [Math.round(data.velocity.x * 100) / 100, Math.round(data.velocity.y * 100) / 100, Math.round(data.velocity.z * 100) / 100],
        t: data.timestamp,
        s: data.sequence,
        f: data.isFollowing,
        a: data.animationState,
        b: data.behaviorState
      }))
    }
    
    return compressed
  }

  public getPlayerPosition(playerId: string): PlayerPositionData | undefined {
    return this.playerPositions.get(playerId)
  }

  public getPetPosition(petId: string): PetPositionData | undefined {
    return this.petPositions.get(petId)
  }

  public getAllPlayerPositions(): Map<string, PlayerPositionData> {
    return new Map(this.playerPositions)
  }

  public getAllPetPositions(): Map<string, PetPositionData> {
    return new Map(this.petPositions)
  }

  public getPositionHistory(): PositionSnapshot[] {
    return [...this.positionHistory]
  }

  public getStats(): PositionStats {
    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<PositionSyncConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    if (newConfig.syncInterval) {
      this.stopSyncTimer()
      this.startSyncTimer()
    }
    
    this.log('Position sync configuration updated', 'info')
  }

  public updateInterpolationConfig(newConfig: Partial<InterpolationConfig>): void {
    this.interpolationConfig = { ...this.interpolationConfig, ...newConfig }
    
    if (newConfig.enabled !== undefined) {
      if (newConfig.enabled) {
        this.startInterpolationTimer()
      } else {
        this.stopInterpolationTimer()
      }
    }
    
    this.log('Interpolation configuration updated', 'info')
  }

  public updatePredictionConfig(newConfig: Partial<PredictionConfig>): void {
    this.predictionConfig = { ...this.predictionConfig, ...newConfig }
    
    if (newConfig.enabled !== undefined) {
      if (newConfig.enabled) {
        this.startPredictionTimer()
      } else {
        this.stopPredictionTimer()
      }
    }
    
    this.log('Prediction configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[PositionSyncManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopSyncTimer()
    this.stopInterpolationTimer()
    this.stopPredictionTimer()
    
    this.playerPositions.clear()
    this.petPositions.clear()
    this.positionHistory = []
    this.interpolationTargets.clear()
    this.predictionTargets.clear()
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Position Sync Manager destroyed', 'info')
  }
}
