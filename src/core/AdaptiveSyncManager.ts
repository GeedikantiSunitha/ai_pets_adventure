import { EventManager } from './EventManager'
import { ConnectionQualityManager, ConnectionQuality, FallbackMode } from './ConnectionQualityManager'

export interface SyncConfig {
  baseSyncRate: number // Base sync rate (FPS)
  minSyncRate: number // Minimum sync rate
  maxSyncRate: number // Maximum sync rate
  adaptiveEnabled: boolean
  qualityBasedAdjustment: boolean
  latencyThresholds: {
    excellent: number
    good: number
    fair: number
    poor: number
    critical: number
  }
  adjustmentSmoothing: number
  emergencyModeThreshold: number
}

export interface SyncState {
  currentRate: number
  targetRate: number
  adjustmentFactor: number
  lastAdjustment: number
  isEmergencyMode: boolean
  qualityLevel: string
  fallbackMode: string
}

export interface SyncMetrics {
  averageRate: number
  rateChanges: number
  emergencyActivations: number
  qualityAdjustments: number
  performanceImpact: number
}

export class AdaptiveSyncManager {
  private static instance: AdaptiveSyncManager | null = null
  private eventManager: EventManager
  private connectionQualityManager: ConnectionQualityManager
  private config: SyncConfig
  private isInitialized: boolean = false
  
  // Sync state
  private syncState: SyncState
  private syncTimer: NodeJS.Timeout | null = null
  private lastSyncTime: number = 0
  
  // Metrics and tracking
  private syncMetrics: SyncMetrics
  private rateHistory: number[] = []
  private performanceHistory: number[] = []
  
  // Callbacks for sync events
  private syncCallbacks: Map<string, (rate: number) => void> = new Map()
  
  // Performance monitoring
  private performanceMonitor: {
    frameTime: number
    frameCount: number
    lastFrameTime: number
    averageFrameTime: number
  } = {
    frameTime: 0,
    frameCount: 0,
    lastFrameTime: 0,
    averageFrameTime: 16.67 // 60 FPS baseline
  }

  constructor(eventManager: EventManager, connectionQualityManager: ConnectionQualityManager) {
    this.eventManager = eventManager
    this.connectionQualityManager = connectionQualityManager
    this.config = this.getDefaultConfig()
    this.syncState = this.getDefaultSyncState()
    this.syncMetrics = this.getDefaultSyncMetrics()
    
    this.initializeSystem()
  }

  public static getInstance(eventManager: EventManager, connectionQualityManager: ConnectionQualityManager): AdaptiveSyncManager {
    if (!AdaptiveSyncManager.instance) {
      AdaptiveSyncManager.instance = new AdaptiveSyncManager(eventManager, connectionQualityManager)
    }
    return AdaptiveSyncManager.instance
  }

  private getDefaultConfig(): SyncConfig {
    return {
      baseSyncRate: 60, // 60 FPS
      minSyncRate: 5, // 5 FPS minimum
      maxSyncRate: 120, // 120 FPS maximum
      adaptiveEnabled: true,
      qualityBasedAdjustment: true,
      latencyThresholds: {
        excellent: 50,
        good: 100,
        fair: 200,
        poor: 400,
        critical: 800
      },
      adjustmentSmoothing: 0.1,
      emergencyModeThreshold: 0.7 // 70% performance degradation
    }
  }

  private getDefaultSyncState(): SyncState {
    return {
      currentRate: 60,
      targetRate: 60,
      adjustmentFactor: 1.0,
      lastAdjustment: Date.now(),
      isEmergencyMode: false,
      qualityLevel: 'excellent',
      fallbackMode: 'normal'
    }
  }

  private getDefaultSyncMetrics(): SyncMetrics {
    return {
      averageRate: 60,
      rateChanges: 0,
      emergencyActivations: 0,
      qualityAdjustments: 0,
      performanceImpact: 0
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Adaptive Sync Manager initializing...', 'info')
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Start sync timer
      this.startSyncTimer()
      
      // Start performance monitoring
      this.startPerformanceMonitoring()
      
      this.log('Adaptive Sync Manager initialized', 'info')
      
      this.eventManager.emit('adaptive-sync:initialized', {
        config: this.config,
        initialState: this.syncState,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Adaptive Sync Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('adaptive-sync:error', {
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
      this.handleFallbackModeChange(data.newMode, data.fallbackMode)
    })

    // Listen for performance events
    this.eventManager.on('performance:frame-time-updated', (data) => {
      this.updatePerformanceMetrics(data.frameTime)
    })

    this.eventManager.on('performance:fps-updated', (data) => {
      this.updatePerformanceMetrics(1000 / data.fps)
    })
  }

  private startSyncTimer(): void {
    const syncInterval = 1000 / this.syncState.currentRate
    this.syncTimer = setInterval(() => {
      this.performSync()
    }, syncInterval)
  }

  private startPerformanceMonitoring(): void {
    // Monitor performance every 100ms
    setInterval(() => {
      this.monitorPerformance()
    }, 100)
  }

  private performSync(): void {
    const now = Date.now()
    const deltaTime = now - this.lastSyncTime
    
    try {
      // Execute sync callbacks
      this.syncCallbacks.forEach((callback, id) => {
        try {
          callback(this.syncState.currentRate)
        } catch (error) {
          this.log(`Sync callback error for ${id}: ${error}`, 'error')
        }
      })
      
      // Update sync metrics
      this.updateSyncMetrics(deltaTime)
      
      // Emit sync event
      this.eventManager.emit('adaptive-sync:sync-performed', {
        rate: this.syncState.currentRate,
        deltaTime,
        timestamp: now
      })
      
      this.lastSyncTime = now
      
    } catch (error) {
      this.log(`Sync performance error: ${error}`, 'error')
    }
  }

  private handleQualityChange(quality: ConnectionQuality): void {
    if (!this.config.adaptiveEnabled) return
    
    const previousLevel = this.syncState.qualityLevel
    this.syncState.qualityLevel = quality.level
    
    if (previousLevel !== quality.level) {
      this.adjustSyncRateForQuality(quality)
      this.syncMetrics.qualityAdjustments++
    }
  }

  private handleFallbackModeChange(mode: string, fallbackMode: FallbackMode): void {
    this.syncState.fallbackMode = mode
    
    // Adjust sync rate based on fallback mode
    this.syncState.targetRate = fallbackMode.syncRate
    
    this.log(`Fallback mode changed to ${mode}, target sync rate: ${fallbackMode.syncRate}`, 'info')
    
    this.eventManager.emit('adaptive-sync:fallback-mode-changed', {
      mode,
      fallbackMode,
      targetRate: fallbackMode.syncRate,
      timestamp: Date.now()
    })
  }

  private adjustSyncRateForQuality(quality: ConnectionQuality): void {
    if (!this.config.qualityBasedAdjustment) return
    
    let targetRate = this.config.baseSyncRate
    
    // Adjust based on quality level
    switch (quality.level) {
      case 'excellent':
        targetRate = this.config.maxSyncRate
        break
      case 'good':
        targetRate = this.config.baseSyncRate
        break
      case 'fair':
        targetRate = this.config.baseSyncRate * 0.75
        break
      case 'poor':
        targetRate = this.config.baseSyncRate * 0.5
        break
      case 'critical':
        targetRate = this.config.minSyncRate
        break
    }
    
    // Adjust based on latency
    if (quality.latency > this.config.latencyThresholds.critical) {
      targetRate = Math.max(this.config.minSyncRate, targetRate * 0.3)
    } else if (quality.latency > this.config.latencyThresholds.poor) {
      targetRate = Math.max(this.config.minSyncRate, targetRate * 0.6)
    } else if (quality.latency > this.config.latencyThresholds.fair) {
      targetRate = Math.max(this.config.minSyncRate, targetRate * 0.8)
    }
    
    // Adjust based on packet loss
    if (quality.packetLoss > 5) {
      targetRate = Math.max(this.config.minSyncRate, targetRate * 0.5)
    } else if (quality.packetLoss > 2) {
      targetRate = Math.max(this.config.minSyncRate, targetRate * 0.7)
    }
    
    // Ensure rate is within bounds
    targetRate = Math.max(this.config.minSyncRate, Math.min(this.config.maxSyncRate, targetRate))
    
    this.setTargetRate(targetRate)
  }

  private setTargetRate(targetRate: number): void {
    const previousRate = this.syncState.targetRate
    this.syncState.targetRate = targetRate
    
    if (Math.abs(targetRate - previousRate) > 1) {
      this.log(`Target sync rate changed: ${previousRate} → ${targetRate}`, 'info')
      
      this.eventManager.emit('adaptive-sync:target-rate-changed', {
        previousRate,
        newRate: targetRate,
        timestamp: Date.now()
      })
    }
  }

  private updatePerformanceMetrics(frameTime: number): void {
    this.performanceMonitor.frameTime = frameTime
    this.performanceMonitor.frameCount++
    
    // Calculate average frame time
    const smoothing = 0.1
    this.performanceMonitor.averageFrameTime = 
      this.performanceMonitor.averageFrameTime * (1 - smoothing) + 
      frameTime * smoothing
    
    // Add to history
    this.performanceHistory.push(frameTime)
    if (this.performanceHistory.length > 100) {
      this.performanceHistory.shift()
    }
    
    // Check for emergency mode
    this.checkEmergencyMode()
  }

  private monitorPerformance(): void {
    const now = performance.now()
    const deltaTime = now - this.performanceMonitor.lastFrameTime
    
    if (deltaTime > 0) {
      this.updatePerformanceMetrics(deltaTime)
    }
    
    this.performanceMonitor.lastFrameTime = now
  }

  private checkEmergencyMode(): void {
    if (this.performanceHistory.length < 10) return
    
    const recentFrames = this.performanceHistory.slice(-10)
    const averageFrameTime = recentFrames.reduce((a, b) => a + b, 0) / recentFrames.length
    const targetFrameTime = 1000 / this.syncState.targetRate
    
    const performanceRatio = averageFrameTime / targetFrameTime
    
    if (performanceRatio > this.config.emergencyModeThreshold && !this.syncState.isEmergencyMode) {
      this.activateEmergencyMode()
    } else if (performanceRatio <= this.config.emergencyModeThreshold * 0.8 && this.syncState.isEmergencyMode) {
      this.deactivateEmergencyMode()
    }
  }

  private activateEmergencyMode(): void {
    this.syncState.isEmergencyMode = true
    this.syncState.targetRate = this.config.minSyncRate
    
    this.syncMetrics.emergencyActivations++
    
    this.log('Emergency mode activated - reducing sync rate to minimum', 'warn')
    
    this.eventManager.emit('adaptive-sync:emergency-mode-activated', {
      targetRate: this.config.minSyncRate,
      timestamp: Date.now()
    })
  }

  private deactivateEmergencyMode(): void {
    this.syncState.isEmergencyMode = false
    
    this.log('Emergency mode deactivated - restoring normal sync rate', 'info')
    
    this.eventManager.emit('adaptive-sync:emergency-mode-deactivated', {
      timestamp: Date.now()
    })
  }

  private updateSyncMetrics(deltaTime: number): void {
    // Update current rate based on actual performance
    const actualRate = 1000 / deltaTime
    const smoothing = this.config.adjustmentSmoothing
    
    this.syncState.currentRate = 
      this.syncState.currentRate * (1 - smoothing) + 
      actualRate * smoothing
    
    // Add to rate history
    this.rateHistory.push(this.syncState.currentRate)
    if (this.rateHistory.length > 100) {
      this.rateHistory.shift()
    }
    
    // Update average rate
    if (this.rateHistory.length > 0) {
      this.syncMetrics.averageRate = 
        this.rateHistory.reduce((a, b) => a + b, 0) / this.rateHistory.length
    }
    
    // Check if rate changed significantly
    if (Math.abs(this.syncState.currentRate - this.syncState.targetRate) > 5) {
      this.adjustSyncRate()
    }
  }

  private adjustSyncRate(): void {
    const previousRate = this.syncState.currentRate
    const targetRate = this.syncState.targetRate
    
    // Smooth adjustment towards target
    const adjustment = (targetRate - this.syncState.currentRate) * this.config.adjustmentSmoothing
    this.syncState.currentRate = Math.max(
      this.config.minSyncRate,
      Math.min(this.config.maxSyncRate, this.syncState.currentRate + adjustment)
    )
    
    // Update sync timer if rate changed significantly
    if (Math.abs(this.syncState.currentRate - previousRate) > 1) {
      this.updateSyncTimer()
      this.syncMetrics.rateChanges++
      
      this.eventManager.emit('adaptive-sync:rate-adjusted', {
        previousRate,
        newRate: this.syncState.currentRate,
        targetRate,
        timestamp: Date.now()
      })
    }
  }

  private updateSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
    }
    
    const syncInterval = 1000 / this.syncState.currentRate
    this.syncTimer = setInterval(() => {
      this.performSync()
    }, syncInterval)
  }

  // Public API methods
  public registerSyncCallback(id: string, callback: (rate: number) => void): void {
    this.syncCallbacks.set(id, callback)
    this.log(`Registered sync callback: ${id}`, 'info')
  }

  public unregisterSyncCallback(id: string): void {
    this.syncCallbacks.delete(id)
    this.log(`Unregistered sync callback: ${id}`, 'info')
  }

  public getCurrentRate(): number {
    return this.syncState.currentRate
  }

  public getTargetRate(): number {
    return this.syncState.targetRate
  }

  public getSyncState(): SyncState {
    return { ...this.syncState }
  }

  public getSyncMetrics(): SyncMetrics {
    return { ...this.syncMetrics }
  }

  public getRateHistory(): number[] {
    return [...this.rateHistory]
  }

  public getPerformanceHistory(): number[] {
    return [...this.performanceHistory]
  }

  public updateConfig(newConfig: Partial<SyncConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('adaptive-sync:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public forceSyncRate(rate: number): void {
    const clampedRate = Math.max(this.config.minSyncRate, Math.min(this.config.maxSyncRate, rate))
    
    this.syncState.currentRate = clampedRate
    this.syncState.targetRate = clampedRate
    
    this.updateSyncTimer()
    
    this.log(`Forced sync rate to: ${clampedRate}`, 'info')
    
    this.eventManager.emit('adaptive-sync:rate-forced', {
      rate: clampedRate,
      timestamp: Date.now()
    })
  }

  public resetToDefault(): void {
    this.syncState = this.getDefaultSyncState()
    this.syncMetrics = this.getDefaultSyncMetrics()
    this.rateHistory = []
    this.performanceHistory = []
    
    this.updateSyncTimer()
    
    this.log('Reset to default sync configuration', 'info')
    
    this.eventManager.emit('adaptive-sync:reset', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[AdaptiveSyncManager] ${message}`)
    
    this.eventManager.emit('adaptive-sync:log', {
      message,
      level,
      timestamp
    })
  }

  public destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
    
    this.syncCallbacks.clear()
    
    this.eventManager.emit('adaptive-sync:destroyed', {
      timestamp: Date.now()
    })
    
    AdaptiveSyncManager.instance = null
  }
}
