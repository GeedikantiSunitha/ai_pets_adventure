import { EventManager } from './EventManager'

export interface ConnectionQuality {
  level: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
  score: number // 0-100
  latency: number
  packetLoss: number
  bandwidth: number
  jitter: number
  stability: number
  timestamp: number
}

export interface NetworkMetrics {
  latency: number
  packetLoss: number
  bandwidth: number
  jitter: number
  connectionStability: number
  signalStrength?: number
  networkType?: string
}

export interface FallbackConfig {
  qualityThresholds: {
    excellent: number // 90-100
    good: number // 70-89
    fair: number // 50-69
    poor: number // 30-49
    critical: number // 0-29
  }
  measurementInterval: number
  historySize: number
  smoothingFactor: number
  enableAdaptiveSync: boolean
  enableFallbackModes: boolean
  criticalLatencyThreshold: number
  criticalPacketLossThreshold: number
}

export interface FallbackMode {
  name: string
  description: string
  syncRate: number
  compressionLevel: number
  predictionEnabled: boolean
  interpolationEnabled: boolean
  priority: 'high' | 'medium' | 'low'
}

export class ConnectionQualityManager {
  private static instance: ConnectionQualityManager | null = null
  private eventManager: EventManager
  private config: FallbackConfig
  private isInitialized: boolean = false
  
  // Quality tracking
  private currentQuality: ConnectionQuality
  private qualityHistory: ConnectionQuality[] = []
  private networkMetrics: NetworkMetrics
  private lastMeasurementTime: number = 0
  
  // Fallback modes
  private fallbackModes: Map<string, FallbackMode> = new Map()
  private currentFallbackMode: string = 'normal'
  
  // Measurement timers
  private measurementTimer: NodeJS.Timeout | null = null
  private qualityCheckTimer: NodeJS.Timeout | null = null
  
  // Performance tracking
  private stats = {
    measurementsTaken: 0,
    qualityChanges: 0,
    fallbackActivations: 0,
    averageLatency: 0,
    averagePacketLoss: 0,
    uptime: 0
  }

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.networkMetrics = this.getDefaultNetworkMetrics()
    this.currentQuality = this.getDefaultQuality()
    
    this.initializeFallbackModes()
    this.initializeSystem()
  }

  public static getInstance(eventManager: EventManager): ConnectionQualityManager {
    if (!ConnectionQualityManager.instance) {
      ConnectionQualityManager.instance = new ConnectionQualityManager(eventManager)
    }
    return ConnectionQualityManager.instance
  }

  private getDefaultConfig(): FallbackConfig {
    return {
      qualityThresholds: {
        excellent: 90,
        good: 70,
        fair: 50,
        poor: 30,
        critical: 0
      },
      measurementInterval: 1000, // 1 second
      historySize: 60, // 1 minute of history
      smoothingFactor: 0.3,
      enableAdaptiveSync: true,
      enableFallbackModes: true,
      criticalLatencyThreshold: 500, // 500ms
      criticalPacketLossThreshold: 10 // 10%
    }
  }

  private getDefaultNetworkMetrics(): NetworkMetrics {
    return {
      latency: 0,
      packetLoss: 0,
      bandwidth: 0,
      jitter: 0,
      connectionStability: 100,
      signalStrength: 100,
      networkType: 'unknown'
    }
  }

  private getDefaultQuality(): ConnectionQuality {
    return {
      level: 'excellent',
      score: 100,
      latency: 0,
      packetLoss: 0,
      bandwidth: 0,
      jitter: 0,
      stability: 100,
      timestamp: Date.now()
    }
  }

  private initializeFallbackModes(): void {
    // Normal mode - best quality
    this.fallbackModes.set('normal', {
      name: 'Normal',
      description: 'Full quality with all features enabled',
      syncRate: 60, // 60 FPS
      compressionLevel: 0,
      predictionEnabled: true,
      interpolationEnabled: true,
      priority: 'high'
    })

    // Reduced mode - slight quality reduction
    this.fallbackModes.set('reduced', {
      name: 'Reduced',
      description: 'Slightly reduced quality for better performance',
      syncRate: 30, // 30 FPS
      compressionLevel: 1,
      predictionEnabled: true,
      interpolationEnabled: true,
      priority: 'high'
    })

    // Minimal mode - significant quality reduction
    this.fallbackModes.set('minimal', {
      name: 'Minimal',
      description: 'Minimal quality for poor connections',
      syncRate: 15, // 15 FPS
      compressionLevel: 2,
      predictionEnabled: false,
      interpolationEnabled: true,
      priority: 'medium'
    })

    // Critical mode - emergency fallback
    this.fallbackModes.set('critical', {
      name: 'Critical',
      description: 'Emergency mode for very poor connections',
      syncRate: 10, // 10 FPS
      compressionLevel: 3,
      predictionEnabled: false,
      interpolationEnabled: false,
      priority: 'low'
    })

    // Offline mode - local processing only
    this.fallbackModes.set('offline', {
      name: 'Offline',
      description: 'Offline mode with local AI processing',
      syncRate: 5, // 5 FPS
      compressionLevel: 4,
      predictionEnabled: false,
      interpolationEnabled: false,
      priority: 'low'
    })
  }

  private initializeSystem(): void {
    try {
      this.log('Connection Quality Manager initializing...', 'info')
      
      // Start measurement timer
      this.startMeasurementTimer()
      
      // Start quality check timer
      this.startQualityCheckTimer()
      
      // Setup event listeners
      this.setupEventListeners()
      
      this.log('Connection Quality Manager initialized', 'info')
      
      this.eventManager.emit('connection-quality:initialized', {
        config: this.config,
        fallbackModes: Array.from(this.fallbackModes.keys()),
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Connection Quality Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('connection-quality:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Listen for network events
    this.eventManager.on('network:latency-measured', (data) => {
      this.updateLatency(data.latency)
    })

    this.eventManager.on('network:packet-loss-detected', (data) => {
      this.updatePacketLoss(data.packetLoss)
    })

    this.eventManager.on('network:bandwidth-measured', (data) => {
      this.updateBandwidth(data.bandwidth)
    })

    this.eventManager.on('network:connection-lost', () => {
      this.handleConnectionLoss()
    })

    this.eventManager.on('network:connection-restored', () => {
      this.handleConnectionRestored()
    })
  }

  private startMeasurementTimer(): void {
    this.measurementTimer = setInterval(() => {
      this.measureNetworkQuality()
    }, this.config.measurementInterval)
  }

  private startQualityCheckTimer(): void {
    this.qualityCheckTimer = setInterval(() => {
      this.checkQualityAndAdjustFallback()
    }, this.config.measurementInterval * 2)
  }

  private measureNetworkQuality(): void {
    try {
      const now = Date.now()
      
      // Simulate network quality measurement
      // In a real implementation, this would use WebRTC stats, ping tests, etc.
      const simulatedLatency = this.simulateLatencyMeasurement()
      const simulatedPacketLoss = this.simulatePacketLossMeasurement()
      const simulatedBandwidth = this.simulateBandwidthMeasurement()
      const simulatedJitter = this.simulateJitterMeasurement()
      
      // Update network metrics
      this.networkMetrics = {
        latency: simulatedLatency,
        packetLoss: simulatedPacketLoss,
        bandwidth: simulatedBandwidth,
        jitter: simulatedJitter,
        connectionStability: this.calculateStability(),
        signalStrength: this.getSignalStrength(),
        networkType: this.getNetworkType()
      }
      
      // Calculate quality score
      const qualityScore = this.calculateQualityScore()
      const qualityLevel = this.getQualityLevel(qualityScore)
      
      // Create quality measurement
      const quality: ConnectionQuality = {
        level: qualityLevel,
        score: qualityScore,
        latency: simulatedLatency,
        packetLoss: simulatedPacketLoss,
        bandwidth: simulatedBandwidth,
        jitter: simulatedJitter,
        stability: this.networkMetrics.connectionStability,
        timestamp: now
      }
      
      // Update current quality with smoothing
      this.updateQualityWithSmoothing(quality)
      
      // Add to history
      this.addToHistory(this.currentQuality)
      
      // Update stats
      this.stats.measurementsTaken++
      this.stats.averageLatency = this.calculateAverageLatency()
      this.stats.averagePacketLoss = this.calculateAveragePacketLoss()
      
      this.lastMeasurementTime = now
      
      // Emit quality update
      this.eventManager.emit('connection-quality:measured', {
        quality: this.currentQuality,
        metrics: this.networkMetrics,
        timestamp: now
      })
      
    } catch (error) {
      this.log(`Failed to measure network quality: ${error}`, 'error')
    }
  }

  private simulateLatencyMeasurement(): number {
    // Simulate realistic latency measurements
    const baseLatency = 50 + Math.random() * 100 // 50-150ms base
    const jitter = (Math.random() - 0.5) * 20 // ±10ms jitter
    return Math.max(0, baseLatency + jitter)
  }

  private simulatePacketLossMeasurement(): number {
    // Simulate packet loss (usually very low)
    return Math.random() * 2 // 0-2% packet loss
  }

  private simulateBandwidthMeasurement(): number {
    // Simulate bandwidth measurement (Mbps)
    return 10 + Math.random() * 90 // 10-100 Mbps
  }

  private simulateJitterMeasurement(): number {
    // Simulate jitter measurement
    return Math.random() * 10 // 0-10ms jitter
  }

  private calculateStability(): number {
    // Calculate connection stability based on recent measurements
    if (this.qualityHistory.length < 5) return 100
    
    const recent = this.qualityHistory.slice(-5)
    const latencies = recent.map(q => q.latency)
    const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length
    const variance = latencies.reduce((sum, lat) => sum + Math.pow(lat - avgLatency, 2), 0) / latencies.length
    const stability = Math.max(0, 100 - (variance / avgLatency) * 100)
    
    return Math.round(stability)
  }

  private getSignalStrength(): number {
    // Simulate signal strength (0-100%)
    return Math.max(0, 100 - Math.random() * 20) // 80-100%
  }

  private getNetworkType(): string {
    // Simulate network type detection
    const types = ['wifi', 'ethernet', '4g', '5g', '3g']
    return types[Math.floor(Math.random() * types.length)]
  }

  private calculateQualityScore(): number {
    // Calculate overall quality score (0-100)
    const latencyScore = Math.max(0, 100 - (this.networkMetrics.latency / 10)) // Penalty for high latency
    const packetLossScore = Math.max(0, 100 - (this.networkMetrics.packetLoss * 10)) // Penalty for packet loss
    const bandwidthScore = Math.min(100, this.networkMetrics.bandwidth) // Higher bandwidth = better score
    const jitterScore = Math.max(0, 100 - (this.networkMetrics.jitter * 5)) // Penalty for jitter
    const stabilityScore = this.networkMetrics.connectionStability
    
    // Weighted average
    const score = (
      latencyScore * 0.3 +
      packetLossScore * 0.25 +
      bandwidthScore * 0.2 +
      jitterScore * 0.15 +
      stabilityScore * 0.1
    )
    
    return Math.round(Math.max(0, Math.min(100, score)))
  }

  private getQualityLevel(score: number): ConnectionQuality['level'] {
    if (score >= this.config.qualityThresholds.excellent) return 'excellent'
    if (score >= this.config.qualityThresholds.good) return 'good'
    if (score >= this.config.qualityThresholds.fair) return 'fair'
    if (score >= this.config.qualityThresholds.poor) return 'poor'
    return 'critical'
  }

  private updateQualityWithSmoothing(newQuality: ConnectionQuality): void {
    // Apply smoothing to prevent rapid quality changes
    const smoothing = this.config.smoothingFactor
    
    this.currentQuality = {
      level: newQuality.level,
      score: Math.round(this.currentQuality.score * (1 - smoothing) + newQuality.score * smoothing),
      latency: this.currentQuality.latency * (1 - smoothing) + newQuality.latency * smoothing,
      packetLoss: this.currentQuality.packetLoss * (1 - smoothing) + newQuality.packetLoss * smoothing,
      bandwidth: this.currentQuality.bandwidth * (1 - smoothing) + newQuality.bandwidth * smoothing,
      jitter: this.currentQuality.jitter * (1 - smoothing) + newQuality.jitter * smoothing,
      stability: this.currentQuality.stability * (1 - smoothing) + newQuality.stability * smoothing,
      timestamp: newQuality.timestamp
    }
  }

  private addToHistory(quality: ConnectionQuality): void {
    this.qualityHistory.push({ ...quality })
    
    // Maintain history size
    if (this.qualityHistory.length > this.config.historySize) {
      this.qualityHistory.shift()
    }
  }

  private checkQualityAndAdjustFallback(): void {
    if (!this.config.enableFallbackModes) return
    
    const previousMode = this.currentFallbackMode
    const newMode = this.determineOptimalFallbackMode()
    
    if (newMode !== previousMode) {
      this.activateFallbackMode(newMode)
      this.stats.qualityChanges++
    }
  }

  private determineOptimalFallbackMode(): string {
    const quality = this.currentQuality
    
    // Check for critical conditions
    if (quality.latency > this.config.criticalLatencyThreshold ||
        quality.packetLoss > this.config.criticalPacketLossThreshold ||
        quality.level === 'critical') {
      return 'critical'
    }
    
    // Check for offline conditions
    if (quality.level === 'critical' && quality.stability < 20) {
      return 'offline'
    }
    
    // Determine mode based on quality level
    switch (quality.level) {
      case 'excellent':
      case 'good':
        return 'normal'
      case 'fair':
        return 'reduced'
      case 'poor':
        return 'minimal'
      default:
        return 'critical'
    }
  }

  private activateFallbackMode(mode: string): void {
    const fallbackMode = this.fallbackModes.get(mode)
    if (!fallbackMode) {
      this.log(`Unknown fallback mode: ${mode}`, 'warn')
      return
    }
    
    const previousMode = this.currentFallbackMode
    this.currentFallbackMode = mode
    
    this.log(`Activating fallback mode: ${mode} (was: ${previousMode})`, 'info')
    
    this.stats.fallbackActivations++
    
    // Emit fallback mode change
    this.eventManager.emit('connection-quality:fallback-mode-changed', {
      previousMode,
      newMode: mode,
      fallbackMode,
      quality: this.currentQuality,
      timestamp: Date.now()
    })
  }

  private handleConnectionLoss(): void {
    this.log('Connection lost - activating offline mode', 'warn')
    this.activateFallbackMode('offline')
    
    this.eventManager.emit('connection-quality:connection-lost', {
      quality: this.currentQuality,
      timestamp: Date.now()
    })
  }

  private handleConnectionRestored(): void {
    this.log('Connection restored - measuring quality', 'info')
    
    // Measure quality immediately
    this.measureNetworkQuality()
    
    this.eventManager.emit('connection-quality:connection-restored', {
      quality: this.currentQuality,
      timestamp: Date.now()
    })
  }

  private updateLatency(latency: number): void {
    this.networkMetrics.latency = latency
  }

  private updatePacketLoss(packetLoss: number): void {
    this.networkMetrics.packetLoss = packetLoss
  }

  private updateBandwidth(bandwidth: number): void {
    this.networkMetrics.bandwidth = bandwidth
  }

  private calculateAverageLatency(): number {
    if (this.qualityHistory.length === 0) return 0
    const sum = this.qualityHistory.reduce((acc, q) => acc + q.latency, 0)
    return sum / this.qualityHistory.length
  }

  private calculateAveragePacketLoss(): number {
    if (this.qualityHistory.length === 0) return 0
    const sum = this.qualityHistory.reduce((acc, q) => acc + q.packetLoss, 0)
    return sum / this.qualityHistory.length
  }

  // Public API methods
  public getCurrentQuality(): ConnectionQuality {
    return { ...this.currentQuality }
  }

  public getNetworkMetrics(): NetworkMetrics {
    return { ...this.networkMetrics }
  }

  public getCurrentFallbackMode(): string {
    return this.currentFallbackMode
  }

  public getFallbackMode(mode: string): FallbackMode | undefined {
    return this.fallbackModes.get(mode)
  }

  public getAllFallbackModes(): Map<string, FallbackMode> {
    return new Map(this.fallbackModes)
  }

  public getQualityHistory(): ConnectionQuality[] {
    return [...this.qualityHistory]
  }

  public getStats(): typeof this.stats {
    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<FallbackConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('connection-quality:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public forceFallbackMode(mode: string): void {
    this.activateFallbackMode(mode)
  }

  public resetStats(): void {
    this.stats = {
      measurementsTaken: 0,
      qualityChanges: 0,
      fallbackActivations: 0,
      averageLatency: 0,
      averagePacketLoss: 0,
      uptime: 0
    }
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[ConnectionQualityManager] ${message}`)
    
    this.eventManager.emit('connection-quality:log', {
      message,
      level,
      timestamp
    })
  }

  public destroy(): void {
    if (this.measurementTimer) {
      clearInterval(this.measurementTimer)
      this.measurementTimer = null
    }
    
    if (this.qualityCheckTimer) {
      clearInterval(this.qualityCheckTimer)
      this.qualityCheckTimer = null
    }
    
    this.eventManager.emit('connection-quality:destroyed', {
      timestamp: Date.now()
    })
    
    ConnectionQualityManager.instance = null
  }
}
