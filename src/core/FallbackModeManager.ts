import { EventManager } from './EventManager'
import { ConnectionQualityManager, FallbackMode } from './ConnectionQualityManager'
import { AdaptiveSyncManager } from './AdaptiveSyncManager'

export interface FallbackModeConfig {
  autoSwitchEnabled: boolean
  manualOverrideEnabled: boolean
  switchDelay: number
  qualityThresholds: {
    upgrade: number
    downgrade: number
  }
  emergencyModeEnabled: boolean
  offlineModeEnabled: boolean
  recoveryAttempts: number
  recoveryInterval: number
}

export interface ModeTransition {
  from: string
  to: string
  reason: string
  timestamp: number
  quality: number
  automatic: boolean
}

export interface FallbackStats {
  totalTransitions: number
  automaticTransitions: number
  manualTransitions: number
  emergencyActivations: number
  offlineActivations: number
  averageTransitionTime: number
  modeDistribution: Map<string, number>
  lastTransition: ModeTransition | null
}

export class FallbackModeManager {
  private static instance: FallbackModeManager | null = null
  private eventManager: EventManager
  private connectionQualityManager: ConnectionQualityManager
  private adaptiveSyncManager: AdaptiveSyncManager
  private config: FallbackModeConfig
  private isInitialized: boolean = false
  
  // Mode management
  private currentMode: string = 'normal'
  private previousMode: string = 'normal'
  private modeHistory: ModeTransition[] = []
  private modeTimers: Map<string, NodeJS.Timeout> = new Map()
  
  // Statistics
  private stats: FallbackStats
  private modeStartTimes: Map<string, number> = new Map()
  
  // Recovery system
  private recoveryAttempts: number = 0
  private recoveryTimer: NodeJS.Timeout | null = null
  private isRecovering: boolean = false
  
  // Manual overrides
  private manualOverrides: Map<string, boolean> = new Map()
  private overrideReasons: Map<string, string> = new Map()

  constructor(
    eventManager: EventManager,
    connectionQualityManager: ConnectionQualityManager,
    adaptiveSyncManager: AdaptiveSyncManager
  ) {
    this.eventManager = eventManager
    this.connectionQualityManager = connectionQualityManager
    this.adaptiveSyncManager = adaptiveSyncManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeSystem()
  }

  public static getInstance(
    eventManager: EventManager,
    connectionQualityManager: ConnectionQualityManager,
    adaptiveSyncManager: AdaptiveSyncManager
  ): FallbackModeManager {
    if (!FallbackModeManager.instance) {
      FallbackModeManager.instance = new FallbackModeManager(
        eventManager,
        connectionQualityManager,
        adaptiveSyncManager
      )
    }
    return FallbackModeManager.instance
  }

  private getDefaultConfig(): FallbackModeConfig {
    return {
      autoSwitchEnabled: true,
      manualOverrideEnabled: true,
      switchDelay: 2000, // 2 seconds
      qualityThresholds: {
        upgrade: 75, // Upgrade when quality > 75%
        downgrade: 25 // Downgrade when quality < 25%
      },
      emergencyModeEnabled: true,
      offlineModeEnabled: true,
      recoveryAttempts: 3,
      recoveryInterval: 5000 // 5 seconds
    }
  }

  private getDefaultStats(): FallbackStats {
    return {
      totalTransitions: 0,
      automaticTransitions: 0,
      manualTransitions: 0,
      emergencyActivations: 0,
      offlineActivations: 0,
      averageTransitionTime: 0,
      modeDistribution: new Map(),
      lastTransition: null
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Fallback Mode Manager initializing...', 'info')
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Initialize mode tracking
      this.modeStartTimes.set(this.currentMode, Date.now())
      
      // Start monitoring
      this.startModeMonitoring()
      
      this.log('Fallback Mode Manager initialized', 'info')
      
      this.eventManager.emit('fallback-mode:initialized', {
        config: this.config,
        currentMode: this.currentMode,
        availableModes: Array.from(this.connectionQualityManager.getAllFallbackModes().keys()),
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Fallback Mode Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('fallback-mode:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Listen for connection quality changes
    this.eventManager.on('connection-quality:measured', (data) => {
      this.handleQualityChange(data.quality)
    })

    this.eventManager.on('connection-quality:fallback-mode-changed', (data) => {
      this.handleExternalModeChange(data.newMode, data.fallbackMode)
    })

    // Listen for connection events
    this.eventManager.on('connection-quality:connection-lost', () => {
      this.handleConnectionLoss()
    })

    this.eventManager.on('connection-quality:connection-restored', () => {
      this.handleConnectionRestored()
    })

    // Listen for emergency events
    this.eventManager.on('adaptive-sync:emergency-mode-activated', () => {
      this.handleEmergencyActivation()
    })

    this.eventManager.on('adaptive-sync:emergency-mode-deactivated', () => {
      this.handleEmergencyDeactivation()
    })
  }

  private startModeMonitoring(): void {
    // Monitor mode changes every 5 seconds
    setInterval(() => {
      this.monitorModeHealth()
    }, 5000)
  }

  private handleQualityChange(quality: any): void {
    if (!this.config.autoSwitchEnabled) return
    
    const qualityScore = quality.score
    const currentMode = this.currentMode
    
    // Determine if we should switch modes
    let targetMode = currentMode
    
    if (qualityScore >= this.config.qualityThresholds.upgrade) {
      targetMode = this.determineUpgradeMode(quality)
    } else if (qualityScore <= this.config.qualityThresholds.downgrade) {
      targetMode = this.determineDowngradeMode(quality)
    }
    
    // Switch mode if different
    if (targetMode !== currentMode) {
      this.scheduleModeTransition(targetMode, 'quality-based', true)
    }
  }

  private determineUpgradeMode(quality: any): string {
    const availableModes = this.connectionQualityManager.getAllFallbackModes()
    
    // Try to upgrade to better modes based on quality
    if (quality.level === 'excellent' && availableModes.has('normal')) {
      return 'normal'
    } else if (quality.level === 'good' && availableModes.has('reduced')) {
      return 'reduced'
    } else if (quality.level === 'fair' && availableModes.has('minimal')) {
      return 'minimal'
    }
    
    return this.currentMode
  }

  private determineDowngradeMode(quality: any): string {
    const availableModes = this.connectionQualityManager.getAllFallbackModes()
    
    // Downgrade to more conservative modes based on quality
    if (quality.level === 'critical' && availableModes.has('critical')) {
      return 'critical'
    } else if (quality.level === 'poor' && availableModes.has('minimal')) {
      return 'minimal'
    } else if (quality.level === 'fair' && availableModes.has('reduced')) {
      return 'reduced'
    }
    
    return this.currentMode
  }

  private handleExternalModeChange(mode: string, fallbackMode: FallbackMode): void {
    // Handle mode changes from external systems (like ConnectionQualityManager)
    if (mode !== this.currentMode) {
      this.transitionToMode(mode, 'external-system', false)
    }
  }

  private handleConnectionLoss(): void {
    if (this.config.offlineModeEnabled) {
      this.transitionToMode('offline', 'connection-lost', true)
      this.stats.offlineActivations++
    }
  }

  private handleConnectionRestored(): void {
    this.isRecovering = true
    this.recoveryAttempts = 0
    
    this.log('Connection restored - starting recovery process', 'info')
    
    this.startRecoveryProcess()
  }

  private startRecoveryProcess(): void {
    if (this.recoveryTimer) {
      clearTimeout(this.recoveryTimer)
    }
    
    this.recoveryTimer = setTimeout(() => {
      this.attemptRecovery()
    }, this.config.recoveryInterval)
  }

  private attemptRecovery(): void {
    if (this.recoveryAttempts >= this.config.recoveryAttempts) {
      this.log('Recovery attempts exhausted', 'warn')
      this.isRecovering = false
      return
    }
    
    this.recoveryAttempts++
    
    const quality = this.connectionQualityManager.getCurrentQuality()
    
    if (quality.score > this.config.qualityThresholds.upgrade) {
      // Quality is good enough, try to upgrade
      const targetMode = this.determineUpgradeMode(quality)
      this.transitionToMode(targetMode, 'recovery-attempt', true)
      this.isRecovering = false
    } else {
      // Quality still poor, try again later
      this.log(`Recovery attempt ${this.recoveryAttempts} failed - quality: ${quality.score}`, 'warn')
      this.startRecoveryProcess()
    }
  }

  private handleEmergencyActivation(): void {
    if (this.config.emergencyModeEnabled) {
      this.transitionToMode('critical', 'emergency-activation', true)
      this.stats.emergencyActivations++
    }
  }

  private handleEmergencyDeactivation(): void {
    // Try to return to a better mode after emergency
    const quality = this.connectionQualityManager.getCurrentQuality()
    const targetMode = this.determineUpgradeMode(quality)
    
    if (targetMode !== this.currentMode) {
      this.transitionToMode(targetMode, 'emergency-deactivation', true)
    }
  }

  private scheduleModeTransition(targetMode: string, reason: string, automatic: boolean): void {
    // Clear any existing timer for this mode
    const timerKey = `${this.currentMode}-${targetMode}`
    if (this.modeTimers.has(timerKey)) {
      clearTimeout(this.modeTimers.get(timerKey)!)
    }
    
    // Schedule the transition
    const timer = setTimeout(() => {
      this.transitionToMode(targetMode, reason, automatic)
      this.modeTimers.delete(timerKey)
    }, this.config.switchDelay)
    
    this.modeTimers.set(timerKey, timer)
    
    this.log(`Scheduled transition: ${this.currentMode} → ${targetMode} (${reason})`, 'info')
  }

  private transitionToMode(targetMode: string, reason: string, automatic: boolean): void {
    const previousMode = this.currentMode
    const quality = this.connectionQualityManager.getCurrentQuality()
    
    // Check if manual override prevents this transition
    if (this.manualOverrides.get(targetMode) === false) {
      this.log(`Manual override prevents transition to ${targetMode}`, 'warn')
      return
    }
    
    // Validate mode exists
    const fallbackMode = this.connectionQualityManager.getFallbackMode(targetMode)
    if (!fallbackMode) {
      this.log(`Invalid target mode: ${targetMode}`, 'error')
      return
    }
    
    // Create transition record
    const transition: ModeTransition = {
      from: previousMode,
      to: targetMode,
      reason,
      timestamp: Date.now(),
      quality: quality.score,
      automatic
    }
    
    // Update state
    this.previousMode = this.currentMode
    this.currentMode = targetMode
    
    // Update statistics
    this.updateStats(transition)
    
    // Update mode timing
    const now = Date.now()
    const previousStartTime = this.modeStartTimes.get(previousMode) || now
    const modeDuration = now - previousStartTime
    
    this.modeStartTimes.set(targetMode, now)
    
    // Log transition
    this.log(`Mode transition: ${previousMode} → ${targetMode} (${reason})`, 'info')
    
    // Emit transition event
    this.eventManager.emit('fallback-mode:transition', {
      transition,
      modeDuration,
      fallbackMode,
      timestamp: now
    })
    
    // Update adaptive sync manager
    this.adaptiveSyncManager.forceSyncRate(fallbackMode.syncRate)
    
    // Handle mode-specific actions
    this.handleModeSpecificActions(targetMode, previousMode)
  }

  private updateStats(transition: ModeTransition): void {
    this.stats.totalTransitions++
    this.stats.lastTransition = transition
    
    if (transition.automatic) {
      this.stats.automaticTransitions++
    } else {
      this.stats.manualTransitions++
    }
    
    // Update mode distribution
    const currentCount = this.stats.modeDistribution.get(transition.to) || 0
    this.stats.modeDistribution.set(transition.to, currentCount + 1)
    
    // Update average transition time
    if (this.modeHistory.length > 0) {
      const lastTransition = this.modeHistory[this.modeHistory.length - 1]
      const transitionTime = transition.timestamp - lastTransition.timestamp
      this.stats.averageTransitionTime = 
        (this.stats.averageTransitionTime * (this.modeHistory.length - 1) + transitionTime) / 
        this.modeHistory.length
    }
    
    // Add to history
    this.modeHistory.push(transition)
    if (this.modeHistory.length > 100) {
      this.modeHistory.shift()
    }
  }

  private handleModeSpecificActions(targetMode: string, previousMode: string): void {
    switch (targetMode) {
      case 'offline':
        this.handleOfflineModeActivation()
        break
      case 'critical':
        this.handleCriticalModeActivation()
        break
      case 'normal':
        this.handleNormalModeActivation()
        break
      default:
        this.log(`Mode-specific actions for ${targetMode} not implemented`, 'info')
    }
  }

  private handleOfflineModeActivation(): void {
    this.log('Offline mode activated - disabling network features', 'warn')
    
    this.eventManager.emit('fallback-mode:offline-activated', {
      timestamp: Date.now()
    })
  }

  private handleCriticalModeActivation(): void {
    this.log('Critical mode activated - enabling emergency features', 'warn')
    
    this.eventManager.emit('fallback-mode:critical-activated', {
      timestamp: Date.now()
    })
  }

  private handleNormalModeActivation(): void {
    this.log('Normal mode activated - enabling all features', 'info')
    
    this.eventManager.emit('fallback-mode:normal-activated', {
      timestamp: Date.now()
    })
  }

  private monitorModeHealth(): void {
    const currentMode = this.connectionQualityManager.getCurrentFallbackMode()
    
    if (currentMode !== this.currentMode) {
      this.log(`Mode mismatch detected: manager=${this.currentMode}, quality=${currentMode}`, 'warn')
      this.transitionToMode(currentMode, 'health-check', true)
    }
  }

  // Public API methods
  public getCurrentMode(): string {
    return this.currentMode
  }

  public getPreviousMode(): string {
    return this.previousMode
  }

  public getModeHistory(): ModeTransition[] {
    return [...this.modeHistory]
  }

  public getStats(): FallbackStats {
    return { ...this.stats }
  }

  public getModeDistribution(): Map<string, number> {
    return new Map(this.stats.modeDistribution)
  }

  public getConfig(): FallbackModeConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<FallbackModeConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('fallback-mode:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public forceMode(mode: string, reason: string = 'manual-override'): void {
    this.transitionToMode(mode, reason, false)
  }

  public setManualOverride(mode: string, enabled: boolean, reason: string = ''): void {
    this.manualOverrides.set(mode, enabled)
    this.overrideReasons.set(mode, reason)
    
    this.log(`Manual override for ${mode}: ${enabled ? 'enabled' : 'disabled'} (${reason})`, 'info')
    
    this.eventManager.emit('fallback-mode:manual-override-changed', {
      mode,
      enabled,
      reason,
      timestamp: Date.now()
    })
  }

  public clearManualOverride(mode: string): void {
    this.manualOverrides.delete(mode)
    this.overrideReasons.delete(mode)
    
    this.log(`Manual override cleared for ${mode}`, 'info')
  }

  public clearAllManualOverrides(): void {
    this.manualOverrides.clear()
    this.overrideReasons.clear()
    
    this.log('All manual overrides cleared', 'info')
  }

  public getManualOverrides(): Map<string, { enabled: boolean; reason: string }> {
    const overrides = new Map()
    this.manualOverrides.forEach((enabled, mode) => {
      overrides.set(mode, {
        enabled,
        reason: this.overrideReasons.get(mode) || ''
      })
    })
    return overrides
  }

  public resetStats(): void {
    this.stats = this.getDefaultStats()
    this.modeHistory = []
    this.modeStartTimes.clear()
    
    this.log('Fallback mode statistics reset', 'info')
    
    this.eventManager.emit('fallback-mode:stats-reset', {
      timestamp: Date.now()
    })
  }

  public isRecoveryInProgress(): boolean {
    return this.isRecovering
  }

  public getRecoveryAttempts(): number {
    return this.recoveryAttempts
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[FallbackModeManager] ${message}`)
    
    this.eventManager.emit('fallback-mode:log', {
      message,
      level,
      timestamp
    })
  }

  public destroy(): void {
    // Clear all timers
    this.modeTimers.forEach(timer => clearTimeout(timer))
    this.modeTimers.clear()
    
    if (this.recoveryTimer) {
      clearTimeout(this.recoveryTimer)
      this.recoveryTimer = null
    }
    
    this.eventManager.emit('fallback-mode:destroyed', {
      timestamp: Date.now()
    })
    
    FallbackModeManager.instance = null
  }
}
