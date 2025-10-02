import { EventManager } from './EventManager'
import { DeviceManager } from './DeviceManager'
import { ProgressSyncManager, SyncConflict, GameProgress } from './ProgressSyncManager'

export interface ConflictResolutionConfig {
  enableAutoResolution: boolean
  resolutionStrategy: 'latest' | 'highest' | 'merge' | 'manual'
  conflictTimeout: number
  enableConflictNotifications: boolean
  enableConflictHistory: boolean
  maxConflictHistory: number
  enableConflictAnalysis: boolean
}

export interface ConflictResolutionRule {
  id: string
  field: string
  condition: string
  resolution: 'local' | 'remote' | 'merge' | 'custom'
  priority: number
  enabled: boolean
}

export interface ConflictAnalysis {
  conflictId: string
  field: string
  localValue: any
  remoteValue: any
  analysis: {
    type: 'numeric' | 'array' | 'object' | 'string' | 'boolean'
    localTimestamp: number
    remoteTimestamp: number
    localVersion: number
    remoteVersion: number
    confidence: number
    recommendation: 'local' | 'remote' | 'merge'
    reason: string
  }
  timestamp: number
}

export interface ConflictResolutionStats {
  totalConflicts: number
  resolvedConflicts: number
  unresolvedConflicts: number
  autoResolvedConflicts: number
  manuallyResolvedConflicts: number
  averageResolutionTime: number
  resolutionSuccessRate: number
  conflictTypes: Map<string, number>
  resolutionStrategies: Map<string, number>
}

export class ConflictResolutionManager {
  private static instance: ConflictResolutionManager | null = null
  private eventManager: EventManager
  private deviceManager: DeviceManager
  private progressSyncManager: ProgressSyncManager
  private config: ConflictResolutionConfig
  private isInitialized: boolean = false
  
  // Conflict management
  private activeConflicts: Map<string, SyncConflict> = new Map()
  private conflictHistory: SyncConflict[] = []
  private resolutionRules: Map<string, ConflictResolutionRule> = new Map()
  private conflictAnalyses: Map<string, ConflictAnalysis> = new Map()
  
  // Statistics
  private stats: ConflictResolutionStats
  private resolutionTimer: NodeJS.Timeout | null = null
  
  // Conflict resolution strategies
  private strategies: Map<string, (conflict: SyncConflict) => Promise<any>> = new Map()

  constructor(
    eventManager: EventManager,
    deviceManager: DeviceManager,
    progressSyncManager: ProgressSyncManager
  ) {
    this.eventManager = eventManager
    this.deviceManager = deviceManager
    this.progressSyncManager = progressSyncManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeSystem()
  }

  public static getInstance(
    eventManager: EventManager,
    deviceManager: DeviceManager,
    progressSyncManager: ProgressSyncManager
  ): ConflictResolutionManager {
    if (!ConflictResolutionManager.instance) {
      ConflictResolutionManager.instance = new ConflictResolutionManager(
        eventManager,
        deviceManager,
        progressSyncManager
      )
    }
    return ConflictResolutionManager.instance
  }

  private getDefaultConfig(): ConflictResolutionConfig {
    return {
      enableAutoResolution: true,
      resolutionStrategy: 'latest',
      conflictTimeout: 60000, // 1 minute
      enableConflictNotifications: true,
      enableConflictHistory: true,
      maxConflictHistory: 100,
      enableConflictAnalysis: true
    }
  }

  private getDefaultStats(): ConflictResolutionStats {
    return {
      totalConflicts: 0,
      resolvedConflicts: 0,
      unresolvedConflicts: 0,
      autoResolvedConflicts: 0,
      manuallyResolvedConflicts: 0,
      averageResolutionTime: 0,
      resolutionSuccessRate: 0,
      conflictTypes: new Map(),
      resolutionStrategies: new Map()
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Conflict Resolution Manager initializing...', 'info')
      
      // Initialize resolution strategies
      this.initializeStrategies()
      
      // Initialize resolution rules
      this.initializeResolutionRules()
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Start resolution timer
      this.startResolutionTimer()
      
      this.log('Conflict Resolution Manager initialized', 'info')
      
      this.eventManager.emit('conflict-resolution:initialized', {
        config: this.config,
        stats: this.stats,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Conflict Resolution Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('conflict-resolution:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private initializeStrategies(): void {
    // Latest strategy - use the most recent value
    this.strategies.set('latest', async (conflict: SyncConflict) => {
      const localTimestamp = this.extractTimestamp(conflict.localValue)
      const remoteTimestamp = this.extractTimestamp(conflict.remoteValue)
      
      return localTimestamp > remoteTimestamp ? conflict.localValue : conflict.remoteValue
    })
    
    // Highest strategy - use the highest numeric value
    this.strategies.set('highest', async (conflict: SyncConflict) => {
      const localNum = this.extractNumericValue(conflict.localValue)
      const remoteNum = this.extractNumericValue(conflict.remoteValue)
      
      return localNum > remoteNum ? conflict.localValue : conflict.remoteValue
    })
    
    // Merge strategy - combine values intelligently
    this.strategies.set('merge', async (conflict: SyncConflict) => {
      return this.mergeValues(conflict.localValue, conflict.remoteValue)
    })
    
    // Manual strategy - require user intervention
    this.strategies.set('manual', async (conflict: SyncConflict) => {
      throw new Error('Manual resolution required')
    })
  }

  private initializeResolutionRules(): void {
    // Level conflicts - use highest
    this.resolutionRules.set('level', {
      id: 'level',
      field: 'level',
      condition: 'numeric',
      resolution: 'highest',
      priority: 1,
      enabled: true
    })
    
    // Experience conflicts - use highest
    this.resolutionRules.set('experience', {
      id: 'experience',
      field: 'experience',
      condition: 'numeric',
      resolution: 'highest',
      priority: 1,
      enabled: true
    })
    
    // Coins conflicts - use highest
    this.resolutionRules.set('coins', {
      id: 'coins',
      field: 'coins',
      condition: 'numeric',
      resolution: 'highest',
      priority: 1,
      enabled: true
    })
    
    // Gems conflicts - use highest
    this.resolutionRules.set('gems', {
      id: 'gems',
      field: 'gems',
      condition: 'numeric',
      resolution: 'highest',
      priority: 1,
      enabled: true
    })
    
    // Achievements conflicts - use merge
    this.resolutionRules.set('achievements', {
      id: 'achievements',
      field: 'achievements',
      condition: 'array',
      resolution: 'merge',
      priority: 2,
      enabled: true
    })
    
    // Quests conflicts - use merge
    this.resolutionRules.set('quests', {
      id: 'quests',
      field: 'quests',
      condition: 'array',
      resolution: 'merge',
      priority: 2,
      enabled: true
    })
    
    // Pets conflicts - use merge
    this.resolutionRules.set('pets', {
      id: 'pets',
      field: 'pets',
      condition: 'array',
      resolution: 'merge',
      priority: 2,
      enabled: true
    })
    
    // Inventory conflicts - use merge
    this.resolutionRules.set('inventory', {
      id: 'inventory',
      field: 'inventory',
      condition: 'array',
      resolution: 'merge',
      priority: 2,
      enabled: true
    })
    
    // Settings conflicts - use latest
    this.resolutionRules.set('settings', {
      id: 'settings',
      field: 'settings',
      condition: 'object',
      resolution: 'latest',
      priority: 3,
      enabled: true
    })
    
    // Statistics conflicts - use merge
    this.resolutionRules.set('statistics', {
      id: 'statistics',
      field: 'statistics',
      condition: 'object',
      resolution: 'merge',
      priority: 2,
      enabled: true
    })
  }

  private setupEventListeners(): void {
    // Listen for conflict events
    this.eventManager.on('progress-sync:conflicts-detected', (data) => {
      this.handleConflictsDetected(data.conflicts, data.device)
    })

    this.eventManager.on('progress-sync:conflict-resolved', (data) => {
      this.handleConflictResolved(data.conflict, data.resolution)
    })

    // Listen for device events
    this.eventManager.on('device-manager:device-synced', (data) => {
      this.handleDeviceSynced(data.device)
    })

    this.eventManager.on('device-manager:device-sync-failed', (data) => {
      this.handleDeviceSyncFailed(data.device, data.error)
    })
  }

  private startResolutionTimer(): void {
    this.resolutionTimer = setInterval(() => {
      this.processActiveConflicts()
    }, 10000) // Check every 10 seconds
  }

  private handleConflictsDetected(conflicts: SyncConflict[], device: any): void {
    this.log(`Conflicts detected for ${device.deviceName}: ${conflicts.length}`, 'warn')
    
    conflicts.forEach(conflict => {
      this.activeConflicts.set(conflict.field, conflict)
      
      // Analyze conflict if enabled
      if (this.config.enableConflictAnalysis) {
        this.analyzeConflict(conflict)
      }
      
      // Notify about conflict
      if (this.config.enableConflictNotifications) {
        this.notifyConflict(conflict, device)
      }
    })
    
    this.updateStats()
    
    this.eventManager.emit('conflict-resolution:conflicts-detected', {
      conflicts,
      device,
      timestamp: Date.now()
    })
  }

  private handleConflictResolved(conflict: SyncConflict, resolution: string): void {
    this.log(`Conflict resolved: ${conflict.field} (${resolution})`, 'info')
    
    this.activeConflicts.delete(conflict.field)
    
    // Add to history
    if (this.config.enableConflictHistory) {
      this.addToHistory(conflict)
    }
    
    this.updateStats()
    
    this.eventManager.emit('conflict-resolution:conflict-resolved', {
      conflict,
      resolution,
      timestamp: Date.now()
    })
  }

  private handleDeviceSynced(device: any): void {
    this.log(`Device synced: ${device.deviceName}`, 'info')
    
    // Check if there are any active conflicts for this device
    const deviceConflicts = Array.from(this.activeConflicts.values())
      .filter(conflict => conflict.deviceId === device.deviceId)
    
    if (deviceConflicts.length > 0) {
      this.log(`Resolving ${deviceConflicts.length} conflicts for ${device.deviceName}`, 'info')
      
      deviceConflicts.forEach(conflict => {
        this.resolveConflict(conflict)
      })
    }
  }

  private handleDeviceSyncFailed(device: any, error: any): void {
    this.log(`Device sync failed: ${device.deviceName} - ${error}`, 'error')
    
    // Mark conflicts as unresolved
    const deviceConflicts = Array.from(this.activeConflicts.values())
      .filter(conflict => conflict.deviceId === device.deviceId)
    
    deviceConflicts.forEach(conflict => {
      conflict.resolution = 'manual'
    })
  }

  private processActiveConflicts(): void {
    if (!this.config.enableAutoResolution) return
    
    const now = Date.now()
    const conflictsToResolve: SyncConflict[] = []
    
    this.activeConflicts.forEach(conflict => {
      // Check if conflict has timed out
      if (now - conflict.timestamp > this.config.conflictTimeout) {
        conflictsToResolve.push(conflict)
      }
    })
    
    conflictsToResolve.forEach(conflict => {
      this.resolveConflict(conflict)
    })
  }

  private resolveConflict(conflict: SyncConflict): void {
    try {
      const rule = this.resolutionRules.get(conflict.field)
      if (!rule || !rule.enabled) {
        this.log(`No resolution rule for field: ${conflict.field}`, 'warn')
        return
      }
      
      const strategy = this.strategies.get(rule.resolution)
      if (!strategy) {
        this.log(`No strategy for resolution: ${rule.resolution}`, 'warn')
        return
      }
      
      strategy(conflict).then(resolvedValue => {
        conflict.resolution = rule.resolution
        conflict.localValue = resolvedValue
        
        this.log(`Conflict auto-resolved: ${conflict.field} (${rule.resolution})`, 'info')
        
        this.eventManager.emit('conflict-resolution:conflict-auto-resolved', {
          conflict,
          resolution: rule.resolution,
          timestamp: Date.now()
        })
        
        // Update progress with resolved value
        this.updateProgressWithResolvedValue(conflict)
        
      }).catch(error => {
        this.log(`Auto-resolution failed for ${conflict.field}: ${error}`, 'error')
        
        this.eventManager.emit('conflict-resolution:auto-resolution-failed', {
          conflict,
          error: error,
          timestamp: Date.now()
        })
      })
      
    } catch (error) {
      this.log(`Conflict resolution error for ${conflict.field}: ${error}`, 'error')
    }
  }

  private analyzeConflict(conflict: SyncConflict): void {
    const analysis: ConflictAnalysis = {
      conflictId: `${conflict.field}_${conflict.timestamp}`,
      field: conflict.field,
      localValue: conflict.localValue,
      remoteValue: conflict.remoteValue,
      analysis: {
        type: this.getConflictType(conflict.localValue),
        localTimestamp: this.extractTimestamp(conflict.localValue),
        remoteTimestamp: this.extractTimestamp(conflict.remoteValue),
        localVersion: this.extractVersion(conflict.localValue),
        remoteVersion: this.extractVersion(conflict.remoteValue),
        confidence: this.calculateConfidence(conflict),
        recommendation: this.getRecommendation(conflict),
        reason: this.getRecommendationReason(conflict)
      },
      timestamp: Date.now()
    }
    
    this.conflictAnalyses.set(analysis.conflictId, analysis)
    
    this.log(`Conflict analyzed: ${conflict.field} (${analysis.analysis.recommendation})`, 'debug')
    
    this.eventManager.emit('conflict-resolution:conflict-analyzed', {
      analysis,
      timestamp: Date.now()
    })
  }

  private getConflictType(value: any): ConflictAnalysis['analysis']['type'] {
    if (typeof value === 'number') return 'numeric'
    if (typeof value === 'boolean') return 'boolean'
    if (typeof value === 'string') return 'string'
    if (Array.isArray(value)) return 'array'
    if (typeof value === 'object') return 'object'
    return 'string'
  }

  private extractTimestamp(value: any): number {
    if (typeof value === 'object' && value.timestamp) {
      return value.timestamp
    }
    if (typeof value === 'object' && value.lastModified) {
      return value.lastModified
    }
    return Date.now()
  }

  private extractVersion(value: any): number {
    if (typeof value === 'object' && value.version) {
      return value.version
    }
    return 1
  }

  private extractNumericValue(value: any): number {
    if (typeof value === 'number') return value
    if (typeof value === 'object' && value.value) return value.value
    if (typeof value === 'object' && value.amount) return value.amount
    return 0
  }

  private calculateConfidence(conflict: SyncConflict): number {
    let confidence = 0.5 // Base confidence
    
    // Increase confidence based on data type
    const type = this.getConflictType(conflict.localValue)
    if (type === 'numeric') confidence += 0.2
    if (type === 'array') confidence += 0.1
    if (type === 'object') confidence += 0.1
    
    // Increase confidence based on timestamps
    const localTime = this.extractTimestamp(conflict.localValue)
    const remoteTime = this.extractTimestamp(conflict.remoteValue)
    const timeDiff = Math.abs(localTime - remoteTime)
    
    if (timeDiff < 60000) confidence += 0.1 // Less than 1 minute
    if (timeDiff < 300000) confidence += 0.05 // Less than 5 minutes
    
    return Math.min(1.0, confidence)
  }

  private getRecommendation(conflict: SyncConflict): 'local' | 'remote' | 'merge' {
    const rule = this.resolutionRules.get(conflict.field)
    if (rule) {
      switch (rule.resolution) {
        case 'highest':
          return this.extractNumericValue(conflict.localValue) > this.extractNumericValue(conflict.remoteValue) ? 'local' : 'remote'
        case 'latest':
          return this.extractTimestamp(conflict.localValue) > this.extractTimestamp(conflict.remoteValue) ? 'local' : 'remote'
        case 'merge':
          return 'merge'
        default:
          return 'local'
      }
    }
    
    // Default recommendation based on timestamp
    return this.extractTimestamp(conflict.localValue) > this.extractTimestamp(conflict.remoteValue) ? 'local' : 'remote'
  }

  private getRecommendationReason(conflict: SyncConflict): string {
    const rule = this.resolutionRules.get(conflict.field)
    if (rule) {
      switch (rule.resolution) {
        case 'highest':
          return 'Using highest numeric value'
        case 'latest':
          return 'Using most recent timestamp'
        case 'merge':
          return 'Merging both values'
        default:
          return 'Using default strategy'
      }
    }
    
    return 'Using timestamp-based resolution'
  }

  private mergeValues(localValue: any, remoteValue: any): any {
    if (Array.isArray(localValue) && Array.isArray(remoteValue)) {
      // Merge arrays by combining unique items
      const merged = [...localValue]
      remoteValue.forEach((item: any) => {
        if (!merged.find((existing: any) => this.isEqual(existing, item))) {
          merged.push(item)
        }
      })
      return merged
    }
    
    if (typeof localValue === 'object' && typeof remoteValue === 'object') {
      // Merge objects by combining properties
      return { ...localValue, ...remoteValue }
    }
    
    // For primitive values, use the local value
    return localValue
  }

  private isEqual(a: any, b: any): boolean {
    if (typeof a === 'object' && typeof b === 'object') {
      return JSON.stringify(a) === JSON.stringify(b)
    }
    return a === b
  }

  private updateProgressWithResolvedValue(conflict: SyncConflict): void {
    const progress = this.progressSyncManager.getCurrentProgress()
    if (progress) {
      const updatedProgress = { ...progress }
      ;(updatedProgress as any)[conflict.field] = conflict.localValue
      
      this.progressSyncManager.updateProgress(updatedProgress)
    }
  }

  private notifyConflict(conflict: SyncConflict, device: any): void {
    this.log(`Conflict notification: ${conflict.field} on ${device.deviceName}`, 'warn')
    
    this.eventManager.emit('conflict-resolution:conflict-notification', {
      conflict,
      device,
      timestamp: Date.now()
    })
  }

  private addToHistory(conflict: SyncConflict): void {
    this.conflictHistory.push({ ...conflict })
    
    // Maintain history size
    if (this.conflictHistory.length > this.config.maxConflictHistory) {
      this.conflictHistory.shift()
    }
  }

  private updateStats(): void {
    this.stats.totalConflicts = this.conflictHistory.length + this.activeConflicts.size
    this.stats.resolvedConflicts = this.conflictHistory.length
    this.stats.unresolvedConflicts = this.activeConflicts.size
    
    // Count resolution strategies
    this.stats.resolutionStrategies.clear()
    this.conflictHistory.forEach(conflict => {
      const count = this.stats.resolutionStrategies.get(conflict.resolution) || 0
      this.stats.resolutionStrategies.set(conflict.resolution, count + 1)
    })
    
    // Count conflict types
    this.stats.conflictTypes.clear()
    this.conflictHistory.forEach(conflict => {
      const type = this.getConflictType(conflict.localValue)
      const count = this.stats.conflictTypes.get(type) || 0
      this.stats.conflictTypes.set(type, count + 1)
    })
    
    // Calculate success rate
    if (this.stats.totalConflicts > 0) {
      this.stats.resolutionSuccessRate = (this.stats.resolvedConflicts / this.stats.totalConflicts) * 100
    }
  }

  // Public API methods
  public getActiveConflicts(): SyncConflict[] {
    return Array.from(this.activeConflicts.values())
  }

  public getConflictHistory(): SyncConflict[] {
    return [...this.conflictHistory]
  }

  public getConflictAnalyses(): ConflictAnalysis[] {
    return Array.from(this.conflictAnalyses.values())
  }

  public getResolutionRules(): ConflictResolutionRule[] {
    return Array.from(this.resolutionRules.values())
  }

  public getStats(): ConflictResolutionStats {
    return { ...this.stats }
  }

  public getConfig(): ConflictResolutionConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<ConflictResolutionConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('conflict-resolution:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public addResolutionRule(rule: ConflictResolutionRule): void {
    this.resolutionRules.set(rule.id, rule)
    
    this.log(`Resolution rule added: ${rule.id}`, 'info')
    
    this.eventManager.emit('conflict-resolution:rule-added', {
      rule,
      timestamp: Date.now()
    })
  }

  public removeResolutionRule(ruleId: string): void {
    this.resolutionRules.delete(ruleId)
    
    this.log(`Resolution rule removed: ${ruleId}`, 'info')
    
    this.eventManager.emit('conflict-resolution:rule-removed', {
      ruleId,
      timestamp: Date.now()
    })
  }

  public updateResolutionRule(ruleId: string, updates: Partial<ConflictResolutionRule>): void {
    const rule = this.resolutionRules.get(ruleId)
    if (rule) {
      const updatedRule = { ...rule, ...updates }
      this.resolutionRules.set(ruleId, updatedRule)
      
      this.log(`Resolution rule updated: ${ruleId}`, 'info')
      
      this.eventManager.emit('conflict-resolution:rule-updated', {
        rule: updatedRule,
        timestamp: Date.now()
      })
    }
  }

  public resolveConflictManually(conflict: SyncConflict, resolution: 'local' | 'remote' | 'merge'): void {
    this.log(`Manual conflict resolution: ${conflict.field} (${resolution})`, 'info')
    
    conflict.resolution = resolution
    
    // Apply resolution
    let resolvedValue: any
    switch (resolution) {
      case 'local':
        resolvedValue = conflict.localValue
        break
      case 'remote':
        resolvedValue = conflict.remoteValue
        break
      case 'merge':
        resolvedValue = this.mergeValues(conflict.localValue, conflict.remoteValue)
        break
    }
    
    conflict.localValue = resolvedValue
    
    this.activeConflicts.delete(conflict.field)
    this.addToHistory(conflict)
    
    this.updateStats()
    
    this.eventManager.emit('conflict-resolution:conflict-manually-resolved', {
      conflict,
      resolution,
      timestamp: Date.now()
    })
    
    // Update progress with resolved value
    this.updateProgressWithResolvedValue(conflict)
  }

  public clearActiveConflicts(): void {
    this.activeConflicts.clear()
    
    this.log('Active conflicts cleared', 'info')
    
    this.eventManager.emit('conflict-resolution:active-conflicts-cleared', {
      timestamp: Date.now()
    })
  }

  public resetStats(): void {
    this.stats = this.getDefaultStats()
    this.conflictHistory = []
    this.conflictAnalyses.clear()
    
    this.log('Conflict resolution statistics reset', 'info')
    
    this.eventManager.emit('conflict-resolution:stats-reset', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[ConflictResolutionManager] ${message}`)
    
    this.eventManager.emit('conflict-resolution:log', {
      message,
      level,
      timestamp
    })
  }

  public destroy(): void {
    if (this.resolutionTimer) {
      clearInterval(this.resolutionTimer)
      this.resolutionTimer = null
    }
    
    this.eventManager.emit('conflict-resolution:destroyed', {
      timestamp: Date.now()
    })
    
    ConflictResolutionManager.instance = null
  }
}
