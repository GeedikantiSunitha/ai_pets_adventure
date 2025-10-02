import { EventManager } from './EventManager'

export interface DeviceInfo {
  deviceId: string
  deviceName: string
  deviceType: 'mobile' | 'tablet' | 'desktop' | 'unknown'
  platform: 'ios' | 'android' | 'windows' | 'macos' | 'linux' | 'unknown'
  userAgent: string
  screenResolution: {
    width: number
    height: number
  }
  capabilities: {
    touch: boolean
    keyboard: boolean
    mouse: boolean
    gamepad: boolean
    webgl: boolean
    webrtc: boolean
    serviceWorker: boolean
  }
  lastSeen: number
  isActive: boolean
  connectionQuality: 'excellent' | 'good' | 'fair' | 'poor' | 'critical'
  syncStatus: 'synced' | 'syncing' | 'conflict' | 'offline' | 'error'
}

export interface DeviceSyncData {
  deviceId: string
  lastSyncTime: number
  syncVersion: number
  gameState: any
  playerProgress: any
  petData: any
  achievements: any[]
  settings: any
  conflicts: any[]
}

export interface DeviceConfig {
  maxDevices: number
  syncInterval: number
  conflictTimeout: number
  offlineSyncDelay: number
  enableAutoSync: boolean
  enableConflictResolution: boolean
  enableCloudBackup: boolean
  syncRetryAttempts: number
  syncRetryDelay: number
}

export interface DeviceStats {
  totalDevices: number
  activeDevices: number
  syncedDevices: number
  conflictedDevices: number
  offlineDevices: number
  lastSyncTime: number
  syncSuccessRate: number
  averageSyncTime: number
  totalSyncs: number
  failedSyncs: number
}

export class DeviceManager {
  private static instance: DeviceManager | null = null
  private eventManager: EventManager
  private config: DeviceConfig
  private isInitialized: boolean = false
  
  // Device tracking
  private devices: Map<string, DeviceInfo> = new Map()
  private currentDevice: DeviceInfo | null = null
  private deviceSyncData: Map<string, DeviceSyncData> = new Map()
  
  // Sync management
  private syncTimer: NodeJS.Timeout | null = null
  private conflictTimer: NodeJS.Timeout | null = null
  private isSyncing: boolean = false
  
  // Statistics
  private stats: DeviceStats
  private syncHistory: Array<{
    deviceId: string
    timestamp: number
    success: boolean
    duration: number
    conflicts: number
  }> = []

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeSystem()
  }

  public static getInstance(eventManager: EventManager): DeviceManager {
    if (!DeviceManager.instance) {
      DeviceManager.instance = new DeviceManager(eventManager)
    }
    return DeviceManager.instance
  }

  private getDefaultConfig(): DeviceConfig {
    return {
      maxDevices: 5,
      syncInterval: 30000, // 30 seconds
      conflictTimeout: 60000, // 1 minute
      offlineSyncDelay: 5000, // 5 seconds
      enableAutoSync: true,
      enableConflictResolution: true,
      enableCloudBackup: true,
      syncRetryAttempts: 3,
      syncRetryDelay: 2000 // 2 seconds
    }
  }

  private getDefaultStats(): DeviceStats {
    return {
      totalDevices: 0,
      activeDevices: 0,
      syncedDevices: 0,
      conflictedDevices: 0,
      offlineDevices: 0,
      lastSyncTime: 0,
      syncSuccessRate: 0,
      averageSyncTime: 0,
      totalSyncs: 0,
      failedSyncs: 0
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Device Manager initializing...', 'info')
      
      // Detect current device
      this.currentDevice = this.detectCurrentDevice()
      
      // Register current device
      this.registerDevice(this.currentDevice)
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Start sync timer
      this.startSyncTimer()
      
      // Start conflict resolution timer
      this.startConflictTimer()
      
      this.log('Device Manager initialized', 'info')
      
      this.eventManager.emit('device-manager:initialized', {
        currentDevice: this.currentDevice,
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Device Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('device-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private detectCurrentDevice(): DeviceInfo {
    const userAgent = navigator.userAgent
    const screen = window.screen
    
    // Detect device type
    let deviceType: DeviceInfo['deviceType'] = 'unknown'
    if (/Mobile|Android|iPhone|iPad/.test(userAgent)) {
      deviceType = 'mobile'
    } else if (/Tablet|iPad/.test(userAgent)) {
      deviceType = 'tablet'
    } else if (/Windows|Mac|Linux/.test(userAgent)) {
      deviceType = 'desktop'
    }
    
    // Detect platform
    let platform: DeviceInfo['platform'] = 'unknown'
    if (/iPhone|iPad|iPod/.test(userAgent)) {
      platform = 'ios'
    } else if (/Android/.test(userAgent)) {
      platform = 'android'
    } else if (/Windows/.test(userAgent)) {
      platform = 'windows'
    } else if (/Mac/.test(userAgent)) {
      platform = 'macos'
    } else if (/Linux/.test(userAgent)) {
      platform = 'linux'
    }
    
    // Detect capabilities
    const capabilities = {
      touch: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
      keyboard: true, // Assume keyboard available
      mouse: 'onmousemove' in window,
      gamepad: 'getGamepads' in navigator,
      webgl: this.detectWebGL(),
      webrtc: this.detectWebRTC(),
      serviceWorker: 'serviceWorker' in navigator
    }
    
    // Generate device ID
    const deviceId = this.generateDeviceId()
    
    return {
      deviceId,
      deviceName: this.generateDeviceName(deviceType, platform),
      deviceType,
      platform,
      userAgent,
      screenResolution: {
        width: screen.width,
        height: screen.height
      },
      capabilities,
      lastSeen: Date.now(),
      isActive: true,
      connectionQuality: 'excellent',
      syncStatus: 'synced'
    }
  }

  private generateDeviceId(): string {
    // Try to get existing device ID from localStorage
    let deviceId = localStorage.getItem('ai-pets-device-id')
    
    if (!deviceId) {
      // Generate new device ID
      deviceId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      localStorage.setItem('ai-pets-device-id', deviceId)
    }
    
    return deviceId
  }

  private generateDeviceName(deviceType: string, platform: string): string {
    const names = {
      mobile: {
        ios: 'iPhone',
        android: 'Android Phone',
        unknown: 'Mobile Device'
      },
      tablet: {
        ios: 'iPad',
        android: 'Android Tablet',
        unknown: 'Tablet'
      },
      desktop: {
        windows: 'Windows PC',
        macos: 'Mac',
        linux: 'Linux PC',
        unknown: 'Desktop'
      },
      unknown: {
        unknown: 'Unknown Device'
      }
    }
    
    return names[deviceType]?.[platform] || 'Unknown Device'
  }

  private detectWebGL(): boolean {
    try {
      const canvas = document.createElement('canvas')
      return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    } catch (e) {
      return false
    }
  }

  private detectWebRTC(): boolean {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
  }

  private setupEventListeners(): void {
    // Listen for visibility changes
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange()
    })
    
    // Listen for online/offline events
    window.addEventListener('online', () => {
      this.handleConnectionRestored()
    })
    
    window.addEventListener('offline', () => {
      this.handleConnectionLost()
    })
    
    // Listen for device orientation changes
    window.addEventListener('orientationchange', () => {
      this.handleOrientationChange()
    })
    
    // Listen for resize events
    window.addEventListener('resize', () => {
      this.handleResize()
    })
  }

  private startSyncTimer(): void {
    if (!this.config.enableAutoSync) return
    
    this.syncTimer = setInterval(() => {
      this.performAutoSync()
    }, this.config.syncInterval)
  }

  private startConflictTimer(): void {
    this.conflictTimer = setInterval(() => {
      this.resolveConflicts()
    }, this.config.conflictTimeout)
  }

  private registerDevice(device: DeviceInfo): void {
    this.devices.set(device.deviceId, device)
    
    // Initialize sync data
    this.deviceSyncData.set(device.deviceId, {
      deviceId: device.deviceId,
      lastSyncTime: Date.now(),
      syncVersion: 1,
      gameState: null,
      playerProgress: null,
      petData: null,
      achievements: [],
      settings: null,
      conflicts: []
    })
    
    this.updateStats()
    
    this.log(`Device registered: ${device.deviceName} (${device.deviceId})`, 'info')
    
    this.eventManager.emit('device-manager:device-registered', {
      device,
      timestamp: Date.now()
    })
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      this.handleDeviceInactive()
    } else {
      this.handleDeviceActive()
    }
  }

  private handleDeviceActive(): void {
    if (this.currentDevice) {
      this.currentDevice.isActive = true
      this.currentDevice.lastSeen = Date.now()
      
      this.log('Device became active', 'info')
      
      this.eventManager.emit('device-manager:device-active', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
      
      // Trigger immediate sync when device becomes active
      if (this.config.enableAutoSync) {
        setTimeout(() => {
          this.performAutoSync()
        }, this.config.offlineSyncDelay)
      }
    }
  }

  private handleDeviceInactive(): void {
    if (this.currentDevice) {
      this.currentDevice.isActive = false
      
      this.log('Device became inactive', 'info')
      
      this.eventManager.emit('device-manager:device-inactive', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
    }
  }

  private handleConnectionRestored(): void {
    if (this.currentDevice) {
      this.currentDevice.connectionQuality = 'excellent'
      this.currentDevice.syncStatus = 'synced'
      
      this.log('Connection restored', 'info')
      
      this.eventManager.emit('device-manager:connection-restored', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
      
      // Trigger sync after connection restore
      setTimeout(() => {
        this.performAutoSync()
      }, this.config.offlineSyncDelay)
    }
  }

  private handleConnectionLost(): void {
    if (this.currentDevice) {
      this.currentDevice.connectionQuality = 'critical'
      this.currentDevice.syncStatus = 'offline'
      
      this.log('Connection lost', 'warn')
      
      this.eventManager.emit('device-manager:connection-lost', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
    }
  }

  private handleOrientationChange(): void {
    if (this.currentDevice) {
      this.currentDevice.screenResolution = {
        width: window.screen.width,
        height: window.screen.height
      }
      
      this.log('Device orientation changed', 'info')
      
      this.eventManager.emit('device-manager:orientation-changed', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
    }
  }

  private handleResize(): void {
    if (this.currentDevice) {
      this.currentDevice.screenResolution = {
        width: window.innerWidth,
        height: window.innerHeight
      }
      
      this.eventManager.emit('device-manager:resize', {
        device: this.currentDevice,
        timestamp: Date.now()
      })
    }
  }

  private performAutoSync(): void {
    if (this.isSyncing) return
    
    this.isSyncing = true
    
    try {
      this.log('Performing auto sync...', 'info')
      
      // Sync all devices
      const syncPromises = Array.from(this.devices.keys()).map(deviceId => 
        this.syncDevice(deviceId)
      )
      
      Promise.all(syncPromises).then(() => {
        this.isSyncing = false
        this.stats.lastSyncTime = Date.now()
        this.stats.totalSyncs++
        
        this.log('Auto sync completed', 'info')
        
        this.eventManager.emit('device-manager:auto-sync-completed', {
          stats: this.stats,
          timestamp: Date.now()
        })
      }).catch(error => {
        this.isSyncing = false
        this.stats.failedSyncs++
        
        this.log(`Auto sync failed: ${error}`, 'error')
        
        this.eventManager.emit('device-manager:auto-sync-failed', {
          error: error,
          timestamp: Date.now()
        })
      })
      
    } catch (error) {
      this.isSyncing = false
      this.stats.failedSyncs++
      
      this.log(`Auto sync error: ${error}`, 'error')
    }
  }

  private syncDevice(deviceId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const device = this.devices.get(deviceId)
      if (!device) {
        reject(new Error(`Device not found: ${deviceId}`))
        return
      }
      
      const startTime = Date.now()
      
      try {
        // Update device sync status
        device.syncStatus = 'syncing'
        
        // Simulate sync process
        setTimeout(() => {
          device.syncStatus = 'synced'
          device.lastSeen = Date.now()
          
          const duration = Date.now() - startTime
          
          // Update sync data
          const syncData = this.deviceSyncData.get(deviceId)
          if (syncData) {
            syncData.lastSyncTime = Date.now()
            syncData.syncVersion++
          }
          
          // Add to sync history
          this.syncHistory.push({
            deviceId,
            timestamp: Date.now(),
            success: true,
            duration,
            conflicts: 0
          })
          
          // Maintain history size
          if (this.syncHistory.length > 100) {
            this.syncHistory.shift()
          }
          
          this.log(`Device ${device.deviceName} synced successfully`, 'info')
          
          this.eventManager.emit('device-manager:device-synced', {
            device,
            duration,
            timestamp: Date.now()
          })
          
          resolve()
        }, Math.random() * 1000 + 500) // Simulate sync time
        
      } catch (error) {
        device.syncStatus = 'error'
        
        const duration = Date.now() - startTime
        
        // Add to sync history
        this.syncHistory.push({
          deviceId,
          timestamp: Date.now(),
          success: false,
          duration,
          conflicts: 0
        })
        
        this.log(`Device ${device.deviceName} sync failed: ${error}`, 'error')
        
        this.eventManager.emit('device-manager:device-sync-failed', {
          device,
          error: error,
          timestamp: Date.now()
        })
        
        reject(error)
      }
    })
  }

  private resolveConflicts(): void {
    if (!this.config.enableConflictResolution) return
    
    const conflictedDevices = Array.from(this.devices.values())
      .filter(device => device.syncStatus === 'conflict')
    
    if (conflictedDevices.length === 0) return
    
    this.log(`Resolving conflicts for ${conflictedDevices.length} devices`, 'info')
    
    conflictedDevices.forEach(device => {
      // Resolve conflicts based on last seen time
      const otherDevices = Array.from(this.devices.values())
        .filter(d => d.deviceId !== device.deviceId)
      
      if (otherDevices.length > 0) {
        const latestDevice = otherDevices.reduce((latest, current) => 
          current.lastSeen > latest.lastSeen ? current : latest
        )
        
        // Use the latest device's data
        device.syncStatus = 'synced'
        device.lastSeen = Date.now()
        
        this.log(`Conflict resolved for ${device.deviceName}`, 'info')
        
        this.eventManager.emit('device-manager:conflict-resolved', {
          device,
          resolvedBy: latestDevice.deviceId,
          timestamp: Date.now()
        })
      }
    })
  }

  private updateStats(): void {
    const devices = Array.from(this.devices.values())
    
    this.stats.totalDevices = devices.length
    this.stats.activeDevices = devices.filter(d => d.isActive).length
    this.stats.syncedDevices = devices.filter(d => d.syncStatus === 'synced').length
    this.stats.conflictedDevices = devices.filter(d => d.syncStatus === 'conflict').length
    this.stats.offlineDevices = devices.filter(d => d.syncStatus === 'offline').length
    
    // Calculate success rate
    if (this.syncHistory.length > 0) {
      const successfulSyncs = this.syncHistory.filter(s => s.success).length
      this.stats.syncSuccessRate = (successfulSyncs / this.syncHistory.length) * 100
    }
    
    // Calculate average sync time
    if (this.syncHistory.length > 0) {
      const totalTime = this.syncHistory.reduce((sum, s) => sum + s.duration, 0)
      this.stats.averageSyncTime = totalTime / this.syncHistory.length
    }
  }

  // Public API methods
  public getCurrentDevice(): DeviceInfo | null {
    return this.currentDevice ? { ...this.currentDevice } : null
  }

  public getAllDevices(): DeviceInfo[] {
    return Array.from(this.devices.values())
  }

  public getDevice(deviceId: string): DeviceInfo | undefined {
    return this.devices.get(deviceId)
  }

  public getDeviceSyncData(deviceId: string): DeviceSyncData | undefined {
    return this.deviceSyncData.get(deviceId)
  }

  public getAllSyncData(): Map<string, DeviceSyncData> {
    return new Map(this.deviceSyncData)
  }

  public getStats(): DeviceStats {
    return { ...this.stats }
  }

  public getSyncHistory(): Array<{
    deviceId: string
    timestamp: number
    success: boolean
    duration: number
    conflicts: number
  }> {
    return [...this.syncHistory]
  }

  public getConfig(): DeviceConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<DeviceConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('device-manager:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public forceSyncDevice(deviceId: string): Promise<void> {
    return this.syncDevice(deviceId)
  }

  public forceSyncAllDevices(): Promise<void> {
    return new Promise((resolve, reject) => {
      const syncPromises = Array.from(this.devices.keys()).map(deviceId => 
        this.syncDevice(deviceId)
      )
      
      Promise.all(syncPromises).then(() => {
        resolve()
      }).catch(error => {
        reject(error)
      })
    })
  }

  public removeDevice(deviceId: string): void {
    if (deviceId === this.currentDevice?.deviceId) {
      this.log('Cannot remove current device', 'warn')
      return
    }
    
    const device = this.devices.get(deviceId)
    if (device) {
      this.devices.delete(deviceId)
      this.deviceSyncData.delete(deviceId)
      
      this.updateStats()
      
      this.log(`Device removed: ${device.deviceName}`, 'info')
      
      this.eventManager.emit('device-manager:device-removed', {
        device,
        timestamp: Date.now()
      })
    }
  }

  public resetStats(): void {
    this.stats = this.getDefaultStats()
    this.syncHistory = []
    
    this.log('Device statistics reset', 'info')
    
    this.eventManager.emit('device-manager:stats-reset', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[DeviceManager] ${message}`)
    
    this.eventManager.emit('device-manager:log', {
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
    
    if (this.conflictTimer) {
      clearInterval(this.conflictTimer)
      this.conflictTimer = null
    }
    
    this.eventManager.emit('device-manager:destroyed', {
      timestamp: Date.now()
    })
    
    DeviceManager.instance = null
  }
}
