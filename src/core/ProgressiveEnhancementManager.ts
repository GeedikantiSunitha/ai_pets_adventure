import { EventManager } from './EventManager'

export interface FeatureCapability {
  id: string
  name: string
  description: string
  requiresOnline: boolean
  requiresWebRTC: boolean
  requiresServiceWorker: boolean
  fallbackAvailable: boolean
  priority: 'critical' | 'high' | 'normal' | 'low'
  dependencies: string[]
}

export interface ProgressiveEnhancementConfig {
  enableOfflineMode: boolean
  enableGracefulDegradation: boolean
  enableFeatureDetection: boolean
  enableLogging: boolean
  offlineModeTimeout: number
  capabilityCheckInterval: number
  fallbackRetryInterval: number
  maxFallbackRetries: number
}

export interface OfflineCapabilities {
  basicGameplay: boolean
  localDataStorage: boolean
  offlineQueue: boolean
  backgroundSync: boolean
  serviceWorker: boolean
  webRTC: boolean
  webSocket: boolean
  pushNotifications: boolean
}

export interface EnhancementLevel {
  level: 'offline' | 'basic' | 'enhanced' | 'full'
  name: string
  description: string
  availableFeatures: string[]
  unavailableFeatures: string[]
  capabilities: OfflineCapabilities
}

export interface ProgressiveEnhancementStats {
  currentLevel: string
  onlineFeatures: number
  offlineFeatures: number
  degradedFeatures: number
  fallbackActivations: number
  capabilityChecks: number
  lastCapabilityCheck: number
  offlineModeDuration: number
  enhancementLevelChanges: number
}

export class ProgressiveEnhancementManager {
  private static instance: ProgressiveEnhancementManager
  private eventManager: EventManager
  private config: ProgressiveEnhancementConfig
  private capabilities: OfflineCapabilities
  private currentEnhancementLevel: EnhancementLevel
  private featureCapabilities: Map<string, FeatureCapability>
  private stats: ProgressiveEnhancementStats
  private capabilityCheckTimer: NodeJS.Timeout | null = null
  private offlineModeStartTime: number = 0
  private isOfflineMode: boolean = false

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.capabilities = this.getDefaultCapabilities()
    this.featureCapabilities = new Map()
    this.stats = this.getDefaultStats()
    
    this.initializeProgressiveEnhancement()
  }

  public static getInstance(eventManager?: EventManager): ProgressiveEnhancementManager {
    if (!ProgressiveEnhancementManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first ProgressiveEnhancementManager instantiation')
      }
      ProgressiveEnhancementManager.instance = new ProgressiveEnhancementManager(eventManager)
    }
    return ProgressiveEnhancementManager.instance
  }

  private getDefaultConfig(): ProgressiveEnhancementConfig {
    return {
      enableOfflineMode: true,
      enableGracefulDegradation: true,
      enableFeatureDetection: true,
      enableLogging: true,
      offlineModeTimeout: 30000, // 30 seconds
      capabilityCheckInterval: 10000, // 10 seconds
      fallbackRetryInterval: 5000, // 5 seconds
      maxFallbackRetries: 3
    }
  }

  private getDefaultCapabilities(): OfflineCapabilities {
    return {
      basicGameplay: true,
      localDataStorage: true,
      offlineQueue: true,
      backgroundSync: false,
      serviceWorker: false,
      webRTC: false,
      webSocket: false,
      pushNotifications: false
    }
  }

  private getDefaultStats(): ProgressiveEnhancementStats {
    return {
      currentLevel: 'offline',
      onlineFeatures: 0,
      offlineFeatures: 0,
      degradedFeatures: 0,
      fallbackActivations: 0,
      capabilityChecks: 0,
      lastCapabilityCheck: 0,
      offlineModeDuration: 0,
      enhancementLevelChanges: 0
    }
  }

  private async initializeProgressiveEnhancement(): Promise<void> {
    try {
      this.initializeFeatureCapabilities()
      this.setupEventListeners()
      this.startCapabilityChecking()
      
      // Initial capability check
      await this.checkCapabilities()
      
      this.log('Progressive Enhancement Manager initialized', 'info')
      
      this.eventManager.emit('progressive-enhancement:initialized', {
        currentLevel: this.currentEnhancementLevel.level,
        capabilities: this.capabilities,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Progressive Enhancement Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('progressive-enhancement:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private initializeFeatureCapabilities(): void {
    const features: FeatureCapability[] = [
      // Basic offline features
      {
        id: 'basic-gameplay',
        name: 'Basic Gameplay',
        description: 'Core game mechanics that work offline',
        requiresOnline: false,
        requiresWebRTC: false,
        requiresServiceWorker: false,
        fallbackAvailable: false,
        priority: 'critical',
        dependencies: []
      },
      {
        id: 'local-data-storage',
        name: 'Local Data Storage',
        description: 'Store game data locally using IndexedDB',
        requiresOnline: false,
        requiresWebRTC: false,
        requiresServiceWorker: false,
        fallbackAvailable: false,
        priority: 'critical',
        dependencies: []
      },
      {
        id: 'offline-queue',
        name: 'Offline Queue',
        description: 'Queue actions when offline for later sync',
        requiresOnline: false,
        requiresWebRTC: false,
        requiresServiceWorker: false,
        fallbackAvailable: false,
        priority: 'high',
        dependencies: ['local-data-storage']
      },
      
      // Enhanced online features
      {
        id: 'webrtc-p2p',
        name: 'WebRTC P2P',
        description: 'Peer-to-peer multiplayer communication',
        requiresOnline: true,
        requiresWebRTC: true,
        requiresServiceWorker: false,
        fallbackAvailable: true,
        priority: 'high',
        dependencies: ['offline-queue']
      },
      {
        id: 'websocket-fallback',
        name: 'WebSocket Fallback',
        description: 'Server relay when P2P fails',
        requiresOnline: true,
        requiresWebRTC: false,
        requiresServiceWorker: false,
        fallbackAvailable: true,
        priority: 'normal',
        dependencies: ['offline-queue']
      },
      {
        id: 'background-sync',
        name: 'Background Sync',
        description: 'Sync data when connection restored',
        requiresOnline: true,
        requiresWebRTC: false,
        requiresServiceWorker: true,
        fallbackAvailable: true,
        priority: 'normal',
        dependencies: ['offline-queue']
      },
      {
        id: 'push-notifications',
        name: 'Push Notifications',
        description: 'Receive notifications when app is closed',
        requiresOnline: true,
        requiresWebRTC: false,
        requiresServiceWorker: true,
        fallbackAvailable: true,
        priority: 'low',
        dependencies: ['background-sync']
      },
      {
        id: 'real-time-chat',
        name: 'Real-time Chat',
        description: 'Live chat with other players',
        requiresOnline: true,
        requiresWebRTC: true,
        requiresServiceWorker: false,
        fallbackAvailable: true,
        priority: 'normal',
        dependencies: ['webrtc-p2p']
      },
      {
        id: 'live-multiplayer',
        name: 'Live Multiplayer',
        description: 'Real-time multiplayer gameplay',
        requiresOnline: true,
        requiresWebRTC: true,
        requiresServiceWorker: false,
        fallbackAvailable: true,
        priority: 'high',
        dependencies: ['webrtc-p2p', 'real-time-chat']
      }
    ]

    features.forEach(feature => {
      this.featureCapabilities.set(feature.id, feature)
    })
  }

  private setupEventListeners(): void {
    // Connection state events
    window.addEventListener('online', () => {
      this.handleConnectionRestore()
    })

    window.addEventListener('offline', () => {
      this.handleConnectionLoss()
    })

    // Service Worker events
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        this.handleServiceWorkerMessage(event.data)
      })
    }

    // WebRTC events
    this.eventManager.on('webrtc:peer:connected', () => {
      this.updateCapability('webRTC', true)
    })

    this.eventManager.on('webrtc:peer:disconnected', () => {
      this.updateCapability('webRTC', false)
    })

    // Background sync events
    this.eventManager.on('background-sync:initialized', () => {
      this.updateCapability('backgroundSync', true)
    })

    this.eventManager.on('background-sync:error', () => {
      this.updateCapability('backgroundSync', false)
    })
  }

  private async checkCapabilities(): Promise<void> {
    try {
      this.stats.capabilityChecks++
      this.stats.lastCapabilityCheck = Date.now()

      // Check basic capabilities
      this.capabilities.basicGameplay = true // Always available
      this.capabilities.localDataStorage = await this.checkIndexedDBSupport()
      this.capabilities.offlineQueue = this.capabilities.localDataStorage

      // Check online capabilities
      this.capabilities.webRTC = await this.checkWebRTCSupport()
      this.capabilities.webSocket = await this.checkWebSocketSupport()
      this.capabilities.serviceWorker = await this.checkServiceWorkerSupport()
      this.capabilities.backgroundSync = this.capabilities.serviceWorker
      this.capabilities.pushNotifications = await this.checkPushNotificationSupport()

      // Determine enhancement level
      const previousLevel = this.currentEnhancementLevel?.level
      this.currentEnhancementLevel = this.determineEnhancementLevel()
      
      if (previousLevel !== this.currentEnhancementLevel.level) {
        this.stats.enhancementLevelChanges++
        this.handleEnhancementLevelChange(previousLevel, this.currentEnhancementLevel.level)
      }

      this.updateStats()
      
      this.log(`Capability check completed - Level: ${this.currentEnhancementLevel.level}`, 'info')
      
      this.eventManager.emit('progressive-enhancement:capabilities-checked', {
        capabilities: this.capabilities,
        enhancementLevel: this.currentEnhancementLevel,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Capability check failed: ${error}`, 'error')
    }
  }

  private async checkIndexedDBSupport(): Promise<boolean> {
    try {
      return 'indexedDB' in window
    } catch {
      return false
    }
  }

  private async checkWebRTCSupport(): Promise<boolean> {
    try {
      return !!(window.RTCPeerConnection || window.webkitRTCPeerConnection)
    } catch {
      return false
    }
  }

  private async checkWebSocketSupport(): Promise<boolean> {
    try {
      return 'WebSocket' in window
    } catch {
      return false
    }
  }

  private async checkServiceWorkerSupport(): Promise<boolean> {
    try {
      return 'serviceWorker' in navigator
    } catch {
      return false
    }
  }

  private async checkPushNotificationSupport(): Promise<boolean> {
    try {
      return 'Notification' in window && 'serviceWorker' in navigator
    } catch {
      return false
    }
  }

  private determineEnhancementLevel(): EnhancementLevel {
    const availableFeatures: string[] = []
    const unavailableFeatures: string[] = []

    // Check each feature capability
    for (const [featureId, feature] of this.featureCapabilities) {
      const isAvailable = this.isFeatureAvailable(feature)
      if (isAvailable) {
        availableFeatures.push(featureId)
      } else {
        unavailableFeatures.push(featureId)
      }
    }

    // Determine level based on available capabilities
    let level: 'offline' | 'basic' | 'enhanced' | 'full'
    let name: string
    let description: string

    if (this.capabilities.webRTC && this.capabilities.serviceWorker && this.capabilities.pushNotifications) {
      level = 'full'
      name = 'Full Enhancement'
      description = 'All features available including P2P multiplayer, background sync, and push notifications'
    } else if (this.capabilities.webRTC && this.capabilities.serviceWorker) {
      level = 'enhanced'
      name = 'Enhanced Mode'
      description = 'P2P multiplayer and background sync available'
    } else if (this.capabilities.webRTC || this.capabilities.webSocket) {
      level = 'basic'
      name = 'Basic Online Mode'
      description = 'Online multiplayer available with fallback support'
    } else {
      level = 'offline'
      name = 'Offline Mode'
      description = 'Basic gameplay and offline queue available'
    }

    return {
      level,
      name,
      description,
      availableFeatures,
      unavailableFeatures,
      capabilities: { ...this.capabilities }
    }
  }

  private isFeatureAvailable(feature: FeatureCapability): boolean {
    // Check online requirement
    if (feature.requiresOnline && !navigator.onLine) {
      return false
    }

    // Check WebRTC requirement
    if (feature.requiresWebRTC && !this.capabilities.webRTC) {
      return false
    }

    // Check Service Worker requirement
    if (feature.requiresServiceWorker && !this.capabilities.serviceWorker) {
      return false
    }

    // Check dependencies
    for (const dependency of feature.dependencies) {
      const depFeature = this.featureCapabilities.get(dependency)
      if (depFeature && !this.isFeatureAvailable(depFeature)) {
        return false
      }
    }

    return true
  }

  private handleEnhancementLevelChange(previousLevel: string, newLevel: string): void {
    this.log(`Enhancement level changed: ${previousLevel} → ${newLevel}`, 'info')
    
    this.eventManager.emit('progressive-enhancement:level-changed', {
      previousLevel,
      newLevel,
      enhancementLevel: this.currentEnhancementLevel,
      timestamp: Date.now()
    })

    // Handle specific level changes
    if (newLevel === 'offline') {
      this.handleOfflineMode()
    } else if (previousLevel === 'offline' && newLevel !== 'offline') {
      this.handleOnlineMode()
    }
  }

  private handleOfflineMode(): void {
    if (!this.isOfflineMode) {
      this.isOfflineMode = true
      this.offlineModeStartTime = Date.now()
      
      this.log('Entering offline mode', 'warn')
      
      this.eventManager.emit('progressive-enhancement:offline-mode', {
        timestamp: Date.now()
      })
    }
  }

  private handleOnlineMode(): void {
    if (this.isOfflineMode) {
      this.isOfflineMode = false
      this.stats.offlineModeDuration = Date.now() - this.offlineModeStartTime
      
      this.log(`Exiting offline mode after ${Math.floor(this.stats.offlineModeDuration / 1000)}s`, 'info')
      
      this.eventManager.emit('progressive-enhancement:online-mode', {
        offlineDuration: this.stats.offlineModeDuration,
        timestamp: Date.now()
      })
    }
  }

  private handleConnectionRestore(): void {
    this.log('Connection restored, checking capabilities', 'info')
    this.checkCapabilities()
  }

  private handleConnectionLoss(): void {
    this.log('Connection lost, entering offline mode', 'warn')
    this.handleOfflineMode()
  }

  private handleServiceWorkerMessage(data: any): void {
    switch (data.type) {
      case 'service-worker-ready':
        this.updateCapability('serviceWorker', true)
        break
      case 'service-worker-error':
        this.updateCapability('serviceWorker', false)
        break
    }
  }

  private updateCapability(capability: keyof OfflineCapabilities, value: boolean): void {
    if (this.capabilities[capability] !== value) {
      this.capabilities[capability] = value
      this.log(`Capability updated: ${capability} = ${value}`, 'info')
      this.checkCapabilities()
    }
  }

  private updateStats(): void {
    this.stats.currentLevel = this.currentEnhancementLevel.level
    this.stats.onlineFeatures = this.currentEnhancementLevel.availableFeatures.length
    this.stats.offlineFeatures = this.featureCapabilities.size - this.currentEnhancementLevel.unavailableFeatures.length
    this.stats.degradedFeatures = this.currentEnhancementLevel.unavailableFeatures.length
  }

  private startCapabilityChecking(): void {
    if (this.capabilityCheckTimer) {
      clearInterval(this.capabilityCheckTimer)
    }

    this.capabilityCheckTimer = setInterval(() => {
      this.checkCapabilities()
    }, this.config.capabilityCheckInterval)
  }

  private stopCapabilityChecking(): void {
    if (this.capabilityCheckTimer) {
      clearInterval(this.capabilityCheckTimer)
      this.capabilityCheckTimer = null
    }
  }

  public getCurrentEnhancementLevel(): EnhancementLevel {
    return { ...this.currentEnhancementLevel }
  }

  public getCapabilities(): OfflineCapabilities {
    return { ...this.capabilities }
  }

  public getFeatureCapabilities(): Map<string, FeatureCapability> {
    return new Map(this.featureCapabilities)
  }

  public getStats(): ProgressiveEnhancementStats {
    return { ...this.stats }
  }

  public isFeatureEnabled(featureId: string): boolean {
    const feature = this.featureCapabilities.get(featureId)
    return feature ? this.isFeatureAvailable(feature) : false
  }

  public getAvailableFeatures(): string[] {
    return this.currentEnhancementLevel.availableFeatures
  }

  public getUnavailableFeatures(): string[] {
    return this.currentEnhancementLevel.unavailableFeatures
  }

  public updateConfig(newConfig: Partial<ProgressiveEnhancementConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart capability checking if interval changed
    if (newConfig.capabilityCheckInterval) {
      this.startCapabilityChecking()
    }
    
    this.log('Progressive enhancement configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[ProgressiveEnhancementManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopCapabilityChecking()
    this.featureCapabilities.clear()
    this.stats = this.getDefaultStats()
    this.capabilities = this.getDefaultCapabilities()
    
    this.log('Progressive Enhancement Manager destroyed', 'info')
  }
}
