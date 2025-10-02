import { EventManager } from './EventManager'

export interface LatencyMeasurement {
  timestamp: number
  roundTripTime: number
  oneWayLatency: number
  jitter: number
  packetLoss: number
  bandwidth: number
  quality: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
}

export interface PredictionState {
  entityId: string
  entityType: 'player' | 'pet' | 'projectile' | 'npc'
  position: { x: number, y: number, z: number }
  velocity: { x: number, y: number, z: number }
  rotation: { x: number, y: number, z: number }
  timestamp: number
  predictedTimestamp: number
  confidence: number
  isValid: boolean
}

export interface LagCompensationData {
  playerId: string
  actionType: string
  actionData: any
  timestamp: number
  serverTimestamp: number
  clientTimestamp: number
  latency: number
  compensationApplied: boolean
}

export interface RollbackState {
  entityId: string
  state: any
  timestamp: number
  rollbackTo: number
  isValid: boolean
}

export interface InterpolationConfig {
  enabled: boolean
  smoothingFactor: number
  maxInterpolationTime: number
  extrapolationEnabled: boolean
  maxExtrapolationTime: number
  adaptiveSmoothing: boolean
}

export interface LatencyCompensationConfig {
  enablePrediction: boolean
  enableLagCompensation: boolean
  enableRollback: boolean
  enableInterpolation: boolean
  enableExtrapolation: boolean
  enableAdaptiveQuality: boolean
  maxLatency: number
  predictionTime: number
  rollbackTime: number
  interpolationTime: number
  extrapolationTime: number
  qualityThresholds: {
    excellent: number
    good: number
    fair: number
    poor: number
  }
  enableLogging: boolean
}

export interface LatencyCompensationStats {
  averageLatency: number
  averageJitter: number
  averagePacketLoss: number
  predictionsPerSecond: number
  rollbacksPerSecond: number
  interpolationsPerSecond: number
  extrapolationsPerSecond: number
  lagCompensationsPerSecond: number
  qualityDistribution: Map<string, number>
  networkQuality: string
  compensationEfficiency: number
  predictionAccuracy: number
  lastMeasurementTime: number
}

export class LatencyCompensationManager {
  private static instance: LatencyCompensationManager
  private eventManager: EventManager
  private config: LatencyCompensationConfig
  private stats: LatencyCompensationStats
  private isInitialized: boolean = false
  
  // Latency tracking
  private latencyMeasurements: LatencyMeasurement[] = []
  private currentLatency: LatencyMeasurement | null = null
  
  // Prediction system
  private predictionStates: Map<string, PredictionState[]> = new Map()
  private predictionEngine: PredictionEngine
  
  // Lag compensation
  private lagCompensationQueue: LagCompensationData[] = []
  private lagCompensator: LagCompensator
  
  // Rollback system
  private rollbackStates: Map<string, RollbackState[]> = new Map()
  private rollbackEngine: RollbackEngine
  
  // Interpolation/Extrapolation
  private interpolationConfig: InterpolationConfig
  private interpolationEngine: InterpolationEngine
  
  // Adaptive quality
  private adaptiveQualityEngine: AdaptiveQualityEngine
  
  // Timers
  private measurementTimer: NodeJS.Timeout | null = null
  private compensationTimer: NodeJS.Timeout | null = null
  private statsTimer: NodeJS.Timeout | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.interpolationConfig = this.getDefaultInterpolationConfig()
    this.predictionEngine = new PredictionEngine()
    this.lagCompensator = new LagCompensator()
    this.rollbackEngine = new RollbackEngine()
    this.interpolationEngine = new InterpolationEngine()
    this.adaptiveQualityEngine = new AdaptiveQualityEngine()
    
    this.initializeLatencyCompensationManager()
  }

  public static getInstance(eventManager?: EventManager): LatencyCompensationManager {
    if (!LatencyCompensationManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first LatencyCompensationManager instantiation')
      }
      LatencyCompensationManager.instance = new LatencyCompensationManager(eventManager)
    }
    return LatencyCompensationManager.instance
  }

  private getDefaultConfig(): LatencyCompensationConfig {
    return {
      enablePrediction: true,
      enableLagCompensation: true,
      enableRollback: true,
      enableInterpolation: true,
      enableExtrapolation: true,
      enableAdaptiveQuality: true,
      maxLatency: 200, // milliseconds
      predictionTime: 100, // milliseconds
      rollbackTime: 200, // milliseconds
      interpolationTime: 50, // milliseconds
      extrapolationTime: 100, // milliseconds
      qualityThresholds: {
        excellent: 50,
        good: 100,
        fair: 150,
        poor: 200
      },
      enableLogging: true
    }
  }

  private getDefaultStats(): LatencyCompensationStats {
    return {
      averageLatency: 0,
      averageJitter: 0,
      averagePacketLoss: 0,
      predictionsPerSecond: 0,
      rollbacksPerSecond: 0,
      interpolationsPerSecond: 0,
      extrapolationsPerSecond: 0,
      lagCompensationsPerSecond: 0,
      qualityDistribution: new Map(),
      networkQuality: 'good',
      compensationEfficiency: 0,
      predictionAccuracy: 0,
      lastMeasurementTime: 0
    }
  }

  private getDefaultInterpolationConfig(): InterpolationConfig {
    return {
      enabled: true,
      smoothingFactor: 0.1,
      maxInterpolationTime: 100,
      extrapolationEnabled: true,
      maxExtrapolationTime: 200,
      adaptiveSmoothing: true
    }
  }

  private async initializeLatencyCompensationManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startMeasurementTimer()
      this.startCompensationTimer()
      this.startStatsTimer()
      
      this.log('Latency Compensation Manager initialized', 'info')
      
      this.eventManager.emit('latency-compensation-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Latency Compensation Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('latency-compensation-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Network events
    this.eventManager.on('network:latency:measured', (data) => {
      this.handleLatencyMeasurement(data)
    })

    this.eventManager.on('network:packet:received', (data) => {
      this.handlePacketReceived(data)
    })

    this.eventManager.on('network:packet:sent', (data) => {
      this.handlePacketSent(data)
    })

    // Game events
    this.eventManager.on('game:player:action', (data) => {
      this.handlePlayerAction(data)
    })

    this.eventManager.on('game:state:update', (data) => {
      this.handleStateUpdate(data)
    })
  }

  public measureLatency(): Promise<LatencyMeasurement> {
    return new Promise((resolve) => {
      const startTime = performance.now()
      
      // Simulate latency measurement
      setTimeout(() => {
        const endTime = performance.now()
        const roundTripTime = endTime - startTime
        const oneWayLatency = roundTripTime / 2
        const jitter = Math.random() * 10 // Simulated jitter
        const packetLoss = Math.random() * 0.05 // Simulated packet loss
        const bandwidth = 1000000 + Math.random() * 5000000 // Simulated bandwidth
        
        const measurement: LatencyMeasurement = {
          timestamp: Date.now(),
          roundTripTime,
          oneWayLatency,
          jitter,
          packetLoss,
          bandwidth,
          quality: this.determineQuality(oneWayLatency, jitter, packetLoss)
        }

        this.addLatencyMeasurement(measurement)
        resolve(measurement)
      }, Math.random() * 100 + 50) // Simulate 50-150ms latency
    })
  }

  private determineQuality(latency: number, jitter: number, packetLoss: number): 'excellent' | 'good' | 'fair' | 'poor' | 'critical' {
    if (latency < this.config.qualityThresholds.excellent && jitter < 5 && packetLoss < 0.01) {
      return 'excellent'
    } else if (latency < this.config.qualityThresholds.good && jitter < 10 && packetLoss < 0.02) {
      return 'good'
    } else if (latency < this.config.qualityThresholds.fair && jitter < 20 && packetLoss < 0.05) {
      return 'fair'
    } else if (latency < this.config.qualityThresholds.poor && jitter < 50 && packetLoss < 0.1) {
      return 'poor'
    } else {
      return 'critical'
    }
  }

  private addLatencyMeasurement(measurement: LatencyMeasurement): void {
    this.latencyMeasurements.push(measurement)
    this.currentLatency = measurement
    
    // Keep only last 100 measurements
    if (this.latencyMeasurements.length > 100) {
      this.latencyMeasurements.shift()
    }

    this.log(`Latency measured: ${measurement.oneWayLatency.toFixed(1)}ms (${measurement.quality})`, 'debug')
    
    this.eventManager.emit('latency-compensation-manager:latency-measured', {
      measurement,
      timestamp: Date.now()
    })
  }

  public predictEntityState(entityId: string, entityType: string, currentState: any): PredictionState | null {
    if (!this.config.enablePrediction) {
      return null
    }

    try {
      const prediction = this.predictionEngine.predictState(
        entityId,
        entityType,
        currentState,
        this.currentLatency,
        this.config
      )

      if (prediction) {
        this.addPredictionState(entityId, prediction)
        this.stats.predictionsPerSecond++
        
        this.log(`Prediction generated for ${entityId}: ${prediction.confidence.toFixed(2)} confidence`, 'debug')
        
        this.eventManager.emit('latency-compensation-manager:prediction-generated', {
          entityId,
          prediction,
          timestamp: Date.now()
        })
      }

      return prediction
    } catch (error) {
      this.log(`Prediction failed for ${entityId}: ${error}`, 'error')
      return null
    }
  }

  private addPredictionState(entityId: string, prediction: PredictionState): void {
    if (!this.predictionStates.has(entityId)) {
      this.predictionStates.set(entityId, [])
    }

    const states = this.predictionStates.get(entityId)!
    states.push(prediction)
    
    // Keep only last 50 predictions per entity
    if (states.length > 50) {
      states.shift()
    }
  }

  public applyLagCompensation(playerId: string, actionType: string, actionData: any): LagCompensationData | null {
    if (!this.config.enableLagCompensation || !this.currentLatency) {
      return null
    }

    try {
      const compensationData: LagCompensationData = {
        playerId,
        actionType,
        actionData,
        timestamp: Date.now(),
        serverTimestamp: Date.now() + this.currentLatency.oneWayLatency,
        clientTimestamp: Date.now(),
        latency: this.currentLatency.oneWayLatency,
        compensationApplied: true
      }

      const compensatedAction = this.lagCompensator.compensateAction(
        compensationData,
        this.currentLatency,
        this.config
      )

      this.lagCompensationQueue.push(compensatedAction)
      this.stats.lagCompensationsPerSecond++

      this.log(`Lag compensation applied for ${playerId}: ${actionType}`, 'debug')
      
      this.eventManager.emit('latency-compensation-manager:lag-compensation-applied', {
        playerId,
        actionType,
        compensationData: compensatedAction,
        timestamp: Date.now()
      })

      return compensatedAction
    } catch (error) {
      this.log(`Lag compensation failed for ${playerId}: ${error}`, 'error')
      return null
    }
  }

  public rollbackEntityState(entityId: string, targetTimestamp: number): boolean {
    if (!this.config.enableRollback) {
      return false
    }

    try {
      const rollbackState = this.rollbackEngine.rollbackToTimestamp(
        entityId,
        targetTimestamp,
        this.rollbackStates.get(entityId) || [],
        this.config
      )

      if (rollbackState) {
        this.addRollbackState(entityId, rollbackState)
        this.stats.rollbacksPerSecond++

        this.log(`Rollback applied for ${entityId} to ${targetTimestamp}`, 'debug')
        
        this.eventManager.emit('latency-compensation-manager:rollback-applied', {
          entityId,
          targetTimestamp,
          rollbackState,
          timestamp: Date.now()
        })

        return true
      }

      return false
    } catch (error) {
      this.log(`Rollback failed for ${entityId}: ${error}`, 'error')
      return false
    }
  }

  private addRollbackState(entityId: string, rollbackState: RollbackState): void {
    if (!this.rollbackStates.has(entityId)) {
      this.rollbackStates.set(entityId, [])
    }

    const states = this.rollbackStates.get(entityId)!
    states.push(rollbackState)
    
    // Keep only last 20 rollback states per entity
    if (states.length > 20) {
      states.shift()
    }
  }

  public interpolateEntityState(entityId: string, fromState: any, toState: any, progress: number): any {
    if (!this.config.enableInterpolation) {
      return toState
    }

    try {
      const interpolatedState = this.interpolationEngine.interpolate(
        fromState,
        toState,
        progress,
        this.interpolationConfig
      )

      this.stats.interpolationsPerSecond++

      this.log(`Interpolation applied for ${entityId}: ${progress.toFixed(2)} progress`, 'debug')
      
      this.eventManager.emit('latency-compensation-manager:interpolation-applied', {
        entityId,
        progress,
        interpolatedState,
        timestamp: Date.now()
      })

      return interpolatedState
    } catch (error) {
      this.log(`Interpolation failed for ${entityId}: ${error}`, 'error')
      return toState
    }
  }

  public extrapolateEntityState(entityId: string, currentState: any, velocity: any, timeDelta: number): any {
    if (!this.config.enableExtrapolation) {
      return currentState
    }

    try {
      const extrapolatedState = this.interpolationEngine.extrapolate(
        currentState,
        velocity,
        timeDelta,
        this.interpolationConfig
      )

      this.stats.extrapolationsPerSecond++

      this.log(`Extrapolation applied for ${entityId}: ${timeDelta.toFixed(2)}ms delta`, 'debug')
      
      this.eventManager.emit('latency-compensation-manager:extrapolation-applied', {
        entityId,
        timeDelta,
        extrapolatedState,
        timestamp: Date.now()
      })

      return extrapolatedState
    } catch (error) {
      this.log(`Extrapolation failed for ${entityId}: ${error}`, 'error')
      return currentState
    }
  }

  public updateAdaptiveQuality(): void {
    if (!this.config.enableAdaptiveQuality) {
      return
    }

    try {
      const qualityUpdate = this.adaptiveQualityEngine.updateQuality(
        this.currentLatency,
        this.stats,
        this.config
      )

      if (qualityUpdate) {
        this.updateConfig(qualityUpdate)
        
        this.log(`Adaptive quality updated: ${qualityUpdate.networkQuality}`, 'info')
        
        this.eventManager.emit('latency-compensation-manager:quality-updated', {
          qualityUpdate,
          timestamp: Date.now()
        })
      }
    } catch (error) {
      this.log(`Adaptive quality update failed: ${error}`, 'error')
    }
  }

  private handleLatencyMeasurement(data: any): void {
    this.addLatencyMeasurement(data.measurement)
  }

  private handlePacketReceived(data: any): void {
    // Process received packet for latency compensation
    this.log(`Packet received: ${data.packetId}`, 'debug')
  }

  private handlePacketSent(data: any): void {
    // Process sent packet for latency compensation
    this.log(`Packet sent: ${data.packetId}`, 'debug')
  }

  private handlePlayerAction(data: any): void {
    const { playerId, actionType, actionData } = data
    this.applyLagCompensation(playerId, actionType, actionData)
  }

  private handleStateUpdate(data: any): void {
    const { entityId, entityType, state } = data
    this.predictEntityState(entityId, entityType, state)
  }

  private startMeasurementTimer(): void {
    this.measurementTimer = setInterval(async () => {
      await this.measureLatency()
    }, 1000) // Measure every second
  }

  private stopMeasurementTimer(): void {
    if (this.measurementTimer) {
      clearInterval(this.measurementTimer)
      this.measurementTimer = null
    }
  }

  private startCompensationTimer(): void {
    this.compensationTimer = setInterval(() => {
      this.updateAdaptiveQuality()
    }, 5000) // Update every 5 seconds
  }

  private stopCompensationTimer(): void {
    if (this.compensationTimer) {
      clearInterval(this.compensationTimer)
      this.compensationTimer = null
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

  private updateStats(): void {
    if (this.latencyMeasurements.length > 0) {
      const recentMeasurements = this.latencyMeasurements.slice(-10)
      this.stats.averageLatency = recentMeasurements.reduce((sum, m) => sum + m.oneWayLatency, 0) / recentMeasurements.length
      this.stats.averageJitter = recentMeasurements.reduce((sum, m) => sum + m.jitter, 0) / recentMeasurements.length
      this.stats.averagePacketLoss = recentMeasurements.reduce((sum, m) => sum + m.packetLoss, 0) / recentMeasurements.length
      this.stats.networkQuality = this.currentLatency?.quality || 'good'
    }

    // Update quality distribution
    this.stats.qualityDistribution.clear()
    for (const measurement of this.latencyMeasurements) {
      const count = this.stats.qualityDistribution.get(measurement.quality) || 0
      this.stats.qualityDistribution.set(measurement.quality, count + 1)
    }

    this.stats.lastMeasurementTime = Date.now()
  }

  public getCurrentLatency(): LatencyMeasurement | null {
    return this.currentLatency
  }

  public getLatencyMeasurements(): LatencyMeasurement[] {
    return [...this.latencyMeasurements]
  }

  public getPredictionStates(entityId: string): PredictionState[] {
    return this.predictionStates.get(entityId) || []
  }

  public getLagCompensationQueue(): LagCompensationData[] {
    return [...this.lagCompensationQueue]
  }

  public getRollbackStates(entityId: string): RollbackState[] {
    return this.rollbackStates.get(entityId) || []
  }

  public getStats(): LatencyCompensationStats {
    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<LatencyCompensationConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.log('Latency compensation configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[LatencyCompensationManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopMeasurementTimer()
    this.stopCompensationTimer()
    this.stopStatsTimer()
    
    this.latencyMeasurements = []
    this.currentLatency = null
    this.predictionStates.clear()
    this.lagCompensationQueue = []
    this.rollbackStates.clear()
    
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Latency Compensation Manager destroyed', 'info')
  }
}

// Supporting Classes
class PredictionEngine {
  predictState(entityId: string, entityType: string, currentState: any, latency: LatencyMeasurement | null, config: LatencyCompensationConfig): PredictionState | null {
    if (!latency) return null

    const predictionTime = config.predictionTime
    const confidence = this.calculateConfidence(latency, currentState)
    
    // Simple prediction based on velocity
    const predictedPosition = {
      x: currentState.position?.x + (currentState.velocity?.x || 0) * predictionTime / 1000,
      y: currentState.position?.y + (currentState.velocity?.y || 0) * predictionTime / 1000,
      z: currentState.position?.z + (currentState.velocity?.z || 0) * predictionTime / 1000
    }

    return {
      entityId,
      entityType: entityType as any,
      position: predictedPosition,
      velocity: currentState.velocity || { x: 0, y: 0, z: 0 },
      rotation: currentState.rotation || { x: 0, y: 0, z: 0 },
      timestamp: Date.now(),
      predictedTimestamp: Date.now() + predictionTime,
      confidence,
      isValid: confidence > 0.5
    }
  }

  private calculateConfidence(latency: LatencyMeasurement, state: any): number {
    // Confidence based on latency and state stability
    const latencyFactor = Math.max(0, 1 - latency.oneWayLatency / 200)
    const stabilityFactor = state.velocity ? 0.8 : 0.5
    return latencyFactor * stabilityFactor
  }
}

class LagCompensator {
  compensateAction(compensationData: LagCompensationData, latency: LatencyMeasurement, config: LatencyCompensationConfig): LagCompensationData {
    // Apply lag compensation by adjusting timestamps
    const compensatedData = { ...compensationData }
    compensatedData.serverTimestamp = compensationData.timestamp + latency.oneWayLatency
    compensatedData.latency = latency.oneWayLatency
    compensatedData.compensationApplied = true
    
    return compensatedData
  }
}

class RollbackEngine {
  rollbackToTimestamp(entityId: string, targetTimestamp: number, states: RollbackState[], config: LatencyCompensationConfig): RollbackState | null {
    // Find the closest state to rollback to
    const closestState = states.find(state => 
      Math.abs(state.timestamp - targetTimestamp) < config.rollbackTime
    )

    if (closestState) {
      return {
        entityId,
        state: closestState.state,
        timestamp: Date.now(),
        rollbackTo: targetTimestamp,
        isValid: true
      }
    }

    return null
  }
}

class InterpolationEngine {
  interpolate(fromState: any, toState: any, progress: number, config: InterpolationConfig): any {
    const interpolated = { ...toState }
    
    if (fromState.position && toState.position) {
      interpolated.position = {
        x: this.lerp(fromState.position.x, toState.position.x, progress),
        y: this.lerp(fromState.position.y, toState.position.y, progress),
        z: this.lerp(fromState.position.z, toState.position.z, progress)
      }
    }

    if (fromState.rotation && toState.rotation) {
      interpolated.rotation = {
        x: this.lerp(fromState.rotation.x, toState.rotation.x, progress),
        y: this.lerp(fromState.rotation.y, toState.rotation.y, progress),
        z: this.lerp(fromState.rotation.z, toState.rotation.z, progress)
      }
    }

    return interpolated
  }

  extrapolate(currentState: any, velocity: any, timeDelta: number, config: InterpolationConfig): any {
    const extrapolated = { ...currentState }
    
    if (currentState.position && velocity) {
      extrapolated.position = {
        x: currentState.position.x + velocity.x * timeDelta / 1000,
        y: currentState.position.y + velocity.y * timeDelta / 1000,
        z: currentState.position.z + velocity.z * timeDelta / 1000
      }
    }

    return extrapolated
  }

  private lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t
  }
}

class AdaptiveQualityEngine {
  updateQuality(latency: LatencyMeasurement | null, stats: LatencyCompensationStats, config: LatencyCompensationConfig): any {
    if (!latency) return null

    const quality = latency.quality
    let qualityUpdate: any = {}

    switch (quality) {
      case 'excellent':
        qualityUpdate = {
          predictionTime: config.predictionTime * 0.8,
          interpolationTime: config.interpolationTime * 0.8,
          extrapolationTime: config.extrapolationTime * 0.8,
          networkQuality: 'excellent'
        }
        break
      case 'good':
        qualityUpdate = {
          predictionTime: config.predictionTime,
          interpolationTime: config.interpolationTime,
          extrapolationTime: config.extrapolationTime,
          networkQuality: 'good'
        }
        break
      case 'fair':
        qualityUpdate = {
          predictionTime: config.predictionTime * 1.2,
          interpolationTime: config.interpolationTime * 1.2,
          extrapolationTime: config.extrapolationTime * 1.2,
          networkQuality: 'fair'
        }
        break
      case 'poor':
        qualityUpdate = {
          predictionTime: config.predictionTime * 1.5,
          interpolationTime: config.interpolationTime * 1.5,
          extrapolationTime: config.extrapolationTime * 1.5,
          networkQuality: 'poor'
        }
        break
      case 'critical':
        qualityUpdate = {
          predictionTime: config.predictionTime * 2,
          interpolationTime: config.interpolationTime * 2,
          extrapolationTime: config.extrapolationTime * 2,
          networkQuality: 'critical'
        }
        break
    }

    return qualityUpdate
  }
}
