import { EventManager } from './EventManager'

export interface PlayerMovement {
  playerId: string
  position: { x: number, y: number, z: number }
  velocity: { x: number, y: number, z: number }
  timestamp: number
  sequenceNumber: number
  isValid: boolean
}

export interface PlayerAction {
  playerId: string
  actionType: string
  actionData: any
  timestamp: number
  position: { x: number, y: number, z: number }
  sequenceNumber: number
  isValid: boolean
}

export interface CheatDetection {
  playerId: string
  cheatType: 'speed_hack' | 'teleportation' | 'resource_duplication' | 'action_spam' | 'invalid_movement' | 'impossible_action'
  severity: 'low' | 'medium' | 'high' | 'critical'
  confidence: number
  evidence: any
  timestamp: number
  action: 'warn' | 'kick' | 'ban' | 'monitor'
}

export interface ValidationRule {
  id: string
  name: string
  description: string
  enabled: boolean
  threshold: number
  action: 'warn' | 'kick' | 'ban' | 'monitor'
  cooldown: number
}

export interface AntiCheatConfig {
  enableMovementValidation: boolean
  enableActionValidation: boolean
  enableSpeedHackDetection: boolean
  enableTeleportationDetection: boolean
  enableResourceValidation: boolean
  enableActionSpamDetection: boolean
  maxMovementSpeed: number
  maxTeleportDistance: number
  maxActionsPerSecond: number
  validationRules: ValidationRule[]
  enableLogging: boolean
  enableAutoBan: boolean
  banDuration: number
  warningThreshold: number
}

export interface AntiCheatStats {
  totalValidations: number
  successfulValidations: number
  failedValidations: number
  cheatsDetected: number
  playersWarned: number
  playersKicked: number
  playersBanned: number
  averageValidationTime: number
  cheatTypesDetected: Map<string, number>
  validationAccuracy: number
  falsePositiveRate: number
  lastValidationTime: number
}

export interface PlayerProfile {
  playerId: string
  joinTime: number
  lastSeen: number
  totalActions: number
  suspiciousActions: number
  warnings: number
  kicks: number
  bans: number
  averageSpeed: number
  maxSpeed: number
  teleportCount: number
  actionHistory: PlayerAction[]
  movementHistory: PlayerMovement[]
  cheatHistory: CheatDetection[]
  trustScore: number
  isBanned: boolean
  banReason?: string
  banExpiry?: number
}

export class AntiCheatManager {
  private static instance: AntiCheatManager
  private eventManager: EventManager
  private config: AntiCheatConfig
  private stats: AntiCheatStats
  private isInitialized: boolean = false
  
  // Player profiles and tracking
  private playerProfiles: Map<string, PlayerProfile> = new Map()
  private validationQueue: Array<{type: string, data: any, timestamp: number}> = []
  
  // Validation engines
  private movementValidator: MovementValidator
  private actionValidator: ActionValidator
  private speedHackDetector: SpeedHackDetector
  private teleportationDetector: TeleportationDetector
  private resourceValidator: ResourceValidator
  private actionSpamDetector: ActionSpamDetector
  
  // Timers
  private validationTimer: NodeJS.Timeout | null = null
  private statsTimer: NodeJS.Timeout | null = null
  private cleanupTimer: NodeJS.Timeout | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.movementValidator = new MovementValidator()
    this.actionValidator = new ActionValidator()
    this.speedHackDetector = new SpeedHackDetector()
    this.teleportationDetector = new TeleportationDetector()
    this.resourceValidator = new ResourceValidator()
    this.actionSpamDetector = new ActionSpamDetector()
    
    this.initializeAntiCheatManager()
  }

  public static getInstance(eventManager?: EventManager): AntiCheatManager {
    if (!AntiCheatManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first AntiCheatManager instantiation')
      }
      AntiCheatManager.instance = new AntiCheatManager(eventManager)
    }
    return AntiCheatManager.instance
  }

  private getDefaultConfig(): AntiCheatConfig {
    return {
      enableMovementValidation: true,
      enableActionValidation: true,
      enableSpeedHackDetection: true,
      enableTeleportationDetection: true,
      enableResourceValidation: true,
      enableActionSpamDetection: true,
      maxMovementSpeed: 20, // units per second
      maxTeleportDistance: 100, // units
      maxActionsPerSecond: 10,
      validationRules: [
        {
          id: 'speed_hack',
          name: 'Speed Hack Detection',
          description: 'Detects players moving faster than allowed',
          enabled: true,
          threshold: 1.5, // 1.5x max speed
          action: 'warn',
          cooldown: 5000
        },
        {
          id: 'teleportation',
          name: 'Teleportation Detection',
          description: 'Detects impossible position changes',
          enabled: true,
          threshold: 100, // max teleport distance
          action: 'kick',
          cooldown: 10000
        },
        {
          id: 'action_spam',
          name: 'Action Spam Detection',
          description: 'Detects excessive action frequency',
          enabled: true,
          threshold: 10, // max actions per second
          action: 'warn',
          cooldown: 3000
        }
      ],
      enableLogging: true,
      enableAutoBan: false,
      banDuration: 3600000, // 1 hour
      warningThreshold: 3
    }
  }

  private getDefaultStats(): AntiCheatStats {
    return {
      totalValidations: 0,
      successfulValidations: 0,
      failedValidations: 0,
      cheatsDetected: 0,
      playersWarned: 0,
      playersKicked: 0,
      playersBanned: 0,
      averageValidationTime: 0,
      cheatTypesDetected: new Map(),
      validationAccuracy: 0,
      falsePositiveRate: 0,
      lastValidationTime: 0
    }
  }

  private async initializeAntiCheatManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startValidationTimer()
      this.startStatsTimer()
      this.startCleanupTimer()
      
      this.log('Anti-Cheat Manager initialized', 'info')
      
      this.eventManager.emit('anti-cheat-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Anti-Cheat Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('anti-cheat-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Game events
    this.eventManager.on('game:player:movement', (data) => {
      this.handlePlayerMovement(data)
    })

    this.eventManager.on('game:player:action', (data) => {
      this.handlePlayerAction(data)
    })

    this.eventManager.on('game:player:resource', (data) => {
      this.handlePlayerResource(data)
    })

    this.eventManager.on('game:player:join', (data) => {
      this.handlePlayerJoin(data)
    })

    this.eventManager.on('game:player:leave', (data) => {
      this.handlePlayerLeave(data)
    })
  }

  public validatePlayerMovement(playerId: string, movement: PlayerMovement): boolean {
    if (!this.config.enableMovementValidation) {
      return true
    }

    const startTime = performance.now()
    this.stats.totalValidations++

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isValid = this.movementValidator.validateMovement(movement, profile, this.config)

      if (isValid) {
        this.stats.successfulValidations++
        this.updatePlayerMovementHistory(playerId, movement)
        this.log(`Movement validated for ${playerId}`, 'debug')
      } else {
        this.stats.failedValidations++
        this.handleCheatDetection(playerId, 'invalid_movement', 'medium', 0.8, movement)
        this.log(`Invalid movement detected for ${playerId}`, 'warn')
      }

      const validationTime = performance.now() - startTime
      this.updateAverageValidationTime(validationTime)
      this.stats.lastValidationTime = Date.now()

      this.eventManager.emit('anti-cheat-manager:movement-validated', {
        playerId,
        movement,
        isValid,
        validationTime,
        timestamp: Date.now()
      })

      return isValid
    } catch (error) {
      this.log(`Movement validation failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  public validatePlayerAction(playerId: string, action: PlayerAction): boolean {
    if (!this.config.enableActionValidation) {
      return true
    }

    const startTime = performance.now()
    this.stats.totalValidations++

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isValid = this.actionValidator.validateAction(action, profile, this.config)

      if (isValid) {
        this.stats.successfulValidations++
        this.updatePlayerActionHistory(playerId, action)
        this.log(`Action validated for ${playerId}`, 'debug')
      } else {
        this.stats.failedValidations++
        this.handleCheatDetection(playerId, 'impossible_action', 'high', 0.9, action)
        this.log(`Invalid action detected for ${playerId}`, 'warn')
      }

      const validationTime = performance.now() - startTime
      this.updateAverageValidationTime(validationTime)
      this.stats.lastValidationTime = Date.now()

      this.eventManager.emit('anti-cheat-manager:action-validated', {
        playerId,
        action,
        isValid,
        validationTime,
        timestamp: Date.now()
      })

      return isValid
    } catch (error) {
      this.log(`Action validation failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  public detectSpeedHack(playerId: string, movement: PlayerMovement): boolean {
    if (!this.config.enableSpeedHackDetection) {
      return false
    }

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isSpeedHack = this.speedHackDetector.detectSpeedHack(movement, profile, this.config)

      if (isSpeedHack) {
        this.handleCheatDetection(playerId, 'speed_hack', 'medium', 0.85, movement)
        this.log(`Speed hack detected for ${playerId}`, 'warn')
      }

      return isSpeedHack
    } catch (error) {
      this.log(`Speed hack detection failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  public detectTeleportation(playerId: string, movement: PlayerMovement): boolean {
    if (!this.config.enableTeleportationDetection) {
      return false
    }

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isTeleportation = this.teleportationDetector.detectTeleportation(movement, profile, this.config)

      if (isTeleportation) {
        this.handleCheatDetection(playerId, 'teleportation', 'high', 0.95, movement)
        this.log(`Teleportation detected for ${playerId}`, 'warn')
      }

      return isTeleportation
    } catch (error) {
      this.log(`Teleportation detection failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  public validatePlayerResource(playerId: string, resourceData: any): boolean {
    if (!this.config.enableResourceValidation) {
      return true
    }

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isValid = this.resourceValidator.validateResource(resourceData, profile, this.config)

      if (!isValid) {
        this.handleCheatDetection(playerId, 'resource_duplication', 'critical', 0.9, resourceData)
        this.log(`Resource duplication detected for ${playerId}`, 'warn')
      }

      return isValid
    } catch (error) {
      this.log(`Resource validation failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  public detectActionSpam(playerId: string, action: PlayerAction): boolean {
    if (!this.config.enableActionSpamDetection) {
      return false
    }

    try {
      const profile = this.getOrCreatePlayerProfile(playerId)
      const isActionSpam = this.actionSpamDetector.detectActionSpam(action, profile, this.config)

      if (isActionSpam) {
        this.handleCheatDetection(playerId, 'action_spam', 'low', 0.7, action)
        this.log(`Action spam detected for ${playerId}`, 'warn')
      }

      return isActionSpam
    } catch (error) {
      this.log(`Action spam detection failed for ${playerId}: ${error}`, 'error')
      return false
    }
  }

  private handleCheatDetection(playerId: string, cheatType: string, severity: string, confidence: number, evidence: any): void {
    const cheatDetection: CheatDetection = {
      playerId,
      cheatType: cheatType as any,
      severity: severity as any,
      confidence,
      evidence,
      timestamp: Date.now(),
      action: this.determineAction(cheatType, severity, confidence)
    }

    this.stats.cheatsDetected++
    this.updateCheatTypeStats(cheatType)

    const profile = this.getOrCreatePlayerProfile(playerId)
    profile.cheatHistory.push(cheatDetection)
    profile.suspiciousActions++

    this.log(`Cheat detected: ${cheatType} (${severity}) for ${playerId} - Confidence: ${(confidence * 100).toFixed(1)}%`, 'warn')

    this.eventManager.emit('anti-cheat-manager:cheat-detected', {
      cheatDetection,
      timestamp: Date.now()
    })

    this.executeAction(cheatDetection)
  }

  private determineAction(cheatType: string, severity: string, confidence: number): 'warn' | 'kick' | 'ban' | 'monitor' {
    const rule = this.config.validationRules.find(r => r.id === cheatType)
    if (!rule) return 'monitor'

    if (confidence >= 0.9 && severity === 'critical') return 'ban'
    if (confidence >= 0.8 && severity === 'high') return 'kick'
    if (confidence >= 0.7 && severity === 'medium') return 'warn'
    
    return rule.action
  }

  private executeAction(cheatDetection: CheatDetection): void {
    const profile = this.getOrCreatePlayerProfile(cheatDetection.playerId)

    switch (cheatDetection.action) {
      case 'warn':
        profile.warnings++
        this.stats.playersWarned++
        this.log(`Warning issued to ${cheatDetection.playerId}`, 'warn')
        break

      case 'kick':
        profile.kicks++
        this.stats.playersKicked++
        this.log(`Player ${cheatDetection.playerId} kicked`, 'warn')
        this.eventManager.emit('anti-cheat-manager:player-kicked', {
          playerId: cheatDetection.playerId,
          reason: cheatDetection.cheatType,
          timestamp: Date.now()
        })
        break

      case 'ban':
        profile.bans++
        profile.isBanned = true
        profile.banReason = cheatDetection.cheatType
        profile.banExpiry = Date.now() + this.config.banDuration
        this.stats.playersBanned++
        this.log(`Player ${cheatDetection.playerId} banned`, 'error')
        this.eventManager.emit('anti-cheat-manager:player-banned', {
          playerId: cheatDetection.playerId,
          reason: cheatDetection.cheatType,
          duration: this.config.banDuration,
          timestamp: Date.now()
        })
        break

      case 'monitor':
        this.log(`Player ${cheatDetection.playerId} under increased monitoring`, 'info')
        break
    }
  }

  private getOrCreatePlayerProfile(playerId: string): PlayerProfile {
    if (!this.playerProfiles.has(playerId)) {
      this.playerProfiles.set(playerId, {
        playerId,
        joinTime: Date.now(),
        lastSeen: Date.now(),
        totalActions: 0,
        suspiciousActions: 0,
        warnings: 0,
        kicks: 0,
        bans: 0,
        averageSpeed: 0,
        maxSpeed: 0,
        teleportCount: 0,
        actionHistory: [],
        movementHistory: [],
        cheatHistory: [],
        trustScore: 1.0,
        isBanned: false
      })
    }

    const profile = this.playerProfiles.get(playerId)!
    profile.lastSeen = Date.now()
    return profile
  }

  private updatePlayerMovementHistory(playerId: string, movement: PlayerMovement): void {
    const profile = this.getOrCreatePlayerProfile(playerId)
    profile.movementHistory.push(movement)
    
    // Keep only last 100 movements
    if (profile.movementHistory.length > 100) {
      profile.movementHistory.shift()
    }

    // Update speed statistics
    const speed = Math.sqrt(movement.velocity.x ** 2 + movement.velocity.y ** 2 + movement.velocity.z ** 2)
    profile.averageSpeed = (profile.averageSpeed + speed) / 2
    profile.maxSpeed = Math.max(profile.maxSpeed, speed)
  }

  private updatePlayerActionHistory(playerId: string, action: PlayerAction): void {
    const profile = this.getOrCreatePlayerProfile(playerId)
    profile.actionHistory.push(action)
    profile.totalActions++
    
    // Keep only last 100 actions
    if (profile.actionHistory.length > 100) {
      profile.actionHistory.shift()
    }
  }

  private updateCheatTypeStats(cheatType: string): void {
    const count = this.stats.cheatTypesDetected.get(cheatType) || 0
    this.stats.cheatTypesDetected.set(cheatType, count + 1)
  }

  private updateAverageValidationTime(validationTime: number): void {
    this.stats.averageValidationTime = (this.stats.averageValidationTime + validationTime) / 2
  }

  private handlePlayerMovement(data: any): void {
    const { playerId, movement } = data
    this.validatePlayerMovement(playerId, movement)
    this.detectSpeedHack(playerId, movement)
    this.detectTeleportation(playerId, movement)
  }

  private handlePlayerAction(data: any): void {
    const { playerId, action } = data
    this.validatePlayerAction(playerId, action)
    this.detectActionSpam(playerId, action)
  }

  private handlePlayerResource(data: any): void {
    const { playerId, resourceData } = data
    this.validatePlayerResource(playerId, resourceData)
  }

  private handlePlayerJoin(data: any): void {
    const { playerId } = data
    this.getOrCreatePlayerProfile(playerId)
    this.log(`Player ${playerId} joined - profile created`, 'info')
  }

  private handlePlayerLeave(data: any): void {
    const { playerId } = data
    this.log(`Player ${playerId} left`, 'info')
  }

  private startValidationTimer(): void {
    this.validationTimer = setInterval(() => {
      this.processValidationQueue()
    }, 100) // Process every 100ms
  }

  private stopValidationTimer(): void {
    if (this.validationTimer) {
      clearInterval(this.validationTimer)
      this.validationTimer = null
    }
  }

  private startStatsTimer(): void {
    this.statsTimer = setInterval(() => {
      this.updateStats()
    }, 1000) // Update every second
  }

  private stopStatsTimer(): void {
    if (this.statsTimer) {
      clearInterval(this.statsTimer)
      this.statsTimer = null
    }
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanupOldData()
    }, 300000) // Cleanup every 5 minutes
  }

  private stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  private processValidationQueue(): void {
    // Process queued validations
    while (this.validationQueue.length > 0) {
      const validation = this.validationQueue.shift()!
      // Process validation based on type
    }
  }

  private updateStats(): void {
    if (this.stats.totalValidations > 0) {
      this.stats.validationAccuracy = this.stats.successfulValidations / this.stats.totalValidations
    }

    this.stats.falsePositiveRate = this.calculateFalsePositiveRate()
  }

  private calculateFalsePositiveRate(): number {
    // Calculate false positive rate based on overturned bans/warnings
    const totalActions = this.stats.playersWarned + this.stats.playersKicked + this.stats.playersBanned
    if (totalActions === 0) return 0
    
    // This would need actual data about overturned actions
    return 0.05 // Assume 5% false positive rate
  }

  private cleanupOldData(): void {
    const now = Date.now()
    const maxAge = 3600000 // 1 hour

    for (const [playerId, profile] of this.playerProfiles) {
      // Clean up old movement history
      profile.movementHistory = profile.movementHistory.filter(
        movement => now - movement.timestamp < maxAge
      )

      // Clean up old action history
      profile.actionHistory = profile.actionHistory.filter(
        action => now - action.timestamp < maxAge
      )

      // Clean up old cheat history
      profile.cheatHistory = profile.cheatHistory.filter(
        cheat => now - cheat.timestamp < maxAge
      )
    }
  }

  public getPlayerProfile(playerId: string): PlayerProfile | null {
    return this.playerProfiles.get(playerId) || null
  }

  public getAllPlayerProfiles(): PlayerProfile[] {
    return Array.from(this.playerProfiles.values())
  }

  public getStats(): AntiCheatStats {
    return { ...this.stats }
  }

  public getConfig(): AntiCheatConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<AntiCheatConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.log('Anti-cheat configuration updated', 'info')
  }

  public banPlayer(playerId: string, reason: string, duration?: number): void {
    const profile = this.getOrCreatePlayerProfile(playerId)
    profile.isBanned = true
    profile.banReason = reason
    profile.banExpiry = Date.now() + (duration || this.config.banDuration)
    profile.bans++

    this.stats.playersBanned++
    this.log(`Player ${playerId} manually banned: ${reason}`, 'warn')

    this.eventManager.emit('anti-cheat-manager:player-banned', {
      playerId,
      reason,
      duration: duration || this.config.banDuration,
      timestamp: Date.now()
    })
  }

  public unbanPlayer(playerId: string): void {
    const profile = this.playerProfiles.get(playerId)
    if (profile) {
      profile.isBanned = false
      profile.banReason = undefined
      profile.banExpiry = undefined
      this.log(`Player ${playerId} unbanned`, 'info')

      this.eventManager.emit('anti-cheat-manager:player-unbanned', {
        playerId,
        timestamp: Date.now()
      })
    }
  }

  public isPlayerBanned(playerId: string): boolean {
    const profile = this.playerProfiles.get(playerId)
    if (!profile) return false

    if (profile.isBanned && profile.banExpiry && Date.now() < profile.banExpiry) {
      return true
    }

    if (profile.isBanned && (!profile.banExpiry || Date.now() >= profile.banExpiry)) {
      // Ban expired, unban player
      this.unbanPlayer(playerId)
      return false
    }

    return false
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[AntiCheatManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopValidationTimer()
    this.stopStatsTimer()
    this.stopCleanupTimer()
    
    this.playerProfiles.clear()
    this.validationQueue = []
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Anti-Cheat Manager destroyed', 'info')
  }
}

// Supporting Classes
class MovementValidator {
  validateMovement(movement: PlayerMovement, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    // Check if movement is within reasonable bounds
    if (!this.isValidPosition(movement.position)) {
      return false
    }

    // Check if velocity is within limits
    if (!this.isValidVelocity(movement.velocity, config)) {
      return false
    }

    // Check sequence number
    if (!this.isValidSequence(movement.sequenceNumber, profile)) {
      return false
    }

    return true
  }

  private isValidPosition(position: { x: number, y: number, z: number }): boolean {
    // Check for NaN or infinite values
    return !isNaN(position.x) && !isNaN(position.y) && !isNaN(position.z) &&
           isFinite(position.x) && isFinite(position.y) && isFinite(position.z)
  }

  private isValidVelocity(velocity: { x: number, y: number, z: number }, config: AntiCheatConfig): boolean {
    const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2 + velocity.z ** 2)
    return speed <= config.maxMovementSpeed
  }

  private isValidSequence(sequenceNumber: number, profile: PlayerProfile): boolean {
    // Check if sequence number is reasonable (not too far ahead)
    const lastSequence = profile.movementHistory[profile.movementHistory.length - 1]?.sequenceNumber || 0
    return sequenceNumber > lastSequence && sequenceNumber - lastSequence < 1000
  }
}

class ActionValidator {
  validateAction(action: PlayerAction, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    // Check if action type is valid
    if (!this.isValidActionType(action.actionType)) {
      return false
    }

    // Check if action data is valid
    if (!this.isValidActionData(action.actionData)) {
      return false
    }

    // Check if action is possible at current position
    if (!this.isActionPossibleAtPosition(action, profile)) {
      return false
    }

    return true
  }

  private isValidActionType(actionType: string): boolean {
    const validTypes = ['move', 'attack', 'interact', 'use_item', 'cast_spell', 'emote']
    return validTypes.includes(actionType)
  }

  private isValidActionData(actionData: any): boolean {
    return actionData !== null && actionData !== undefined
  }

  private isActionPossibleAtPosition(action: PlayerAction, profile: PlayerProfile): boolean {
    // Check if action is possible at the player's current position
    // This would need game-specific logic
    return true
  }
}

class SpeedHackDetector {
  detectSpeedHack(movement: PlayerMovement, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    const speed = Math.sqrt(movement.velocity.x ** 2 + movement.velocity.y ** 2 + movement.velocity.z ** 2)
    const maxAllowedSpeed = config.maxMovementSpeed * 1.5 // 1.5x tolerance

    if (speed > maxAllowedSpeed) {
      return true
    }

    // Check for sudden speed changes
    if (profile.movementHistory.length > 0) {
      const lastMovement = profile.movementHistory[profile.movementHistory.length - 1]
      const lastSpeed = Math.sqrt(lastMovement.velocity.x ** 2 + lastMovement.velocity.y ** 2 + lastMovement.velocity.z ** 2)
      
      if (Math.abs(speed - lastSpeed) > config.maxMovementSpeed) {
        return true
      }
    }

    return false
  }
}

class TeleportationDetector {
  detectTeleportation(movement: PlayerMovement, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    if (profile.movementHistory.length === 0) {
      return false
    }

    const lastMovement = profile.movementHistory[profile.movementHistory.length - 1]
    const distance = Math.sqrt(
      (movement.position.x - lastMovement.position.x) ** 2 +
      (movement.position.y - lastMovement.position.y) ** 2 +
      (movement.position.z - lastMovement.position.z) ** 2
    )

    const timeDelta = movement.timestamp - lastMovement.timestamp
    const maxPossibleDistance = config.maxMovementSpeed * (timeDelta / 1000)

    if (distance > maxPossibleDistance && distance > config.maxTeleportDistance) {
      profile.teleportCount++
      return true
    }

    return false
  }
}

class ResourceValidator {
  validateResource(resourceData: any, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    // Check for impossible resource amounts
    if (resourceData.amount && resourceData.amount < 0) {
      return false
    }

    // Check for resource duplication patterns
    if (this.detectResourceDuplication(resourceData, profile)) {
      return false
    }

    return true
  }

  private detectResourceDuplication(resourceData: any, profile: PlayerProfile): boolean {
    // Check for suspicious resource gain patterns
    // This would need game-specific logic
    return false
  }
}

class ActionSpamDetector {
  detectActionSpam(action: PlayerAction, profile: PlayerProfile, config: AntiCheatConfig): boolean {
    const now = Date.now()
    const recentActions = profile.actionHistory.filter(
      a => now - a.timestamp < 1000 // Last second
    )

    if (recentActions.length >= config.maxActionsPerSecond) {
      return true
    }

    // Check for rapid-fire actions of the same type
    const sameTypeActions = recentActions.filter(a => a.actionType === action.actionType)
    if (sameTypeActions.length >= 5) { // 5 of same type per second
      return true
    }

    return false
  }
}
