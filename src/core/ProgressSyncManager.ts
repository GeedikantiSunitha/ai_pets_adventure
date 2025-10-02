import { EventManager } from './EventManager'
import { DeviceManager, DeviceInfo, DeviceSyncData } from './DeviceManager'

export interface GameProgress {
  playerId: string
  level: number
  experience: number
  coins: number
  gems: number
  achievements: Achievement[]
  quests: QuestProgress[]
  pets: PetProgress[]
  inventory: InventoryItem[]
  settings: GameSettings
  statistics: GameStatistics
  lastPlayed: number
  playTime: number
  version: string
}

export interface Achievement {
  id: string
  name: string
  description: string
  unlockedAt: number
  progress: number
  maxProgress: number
  category: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

export interface QuestProgress {
  questId: string
  status: 'not_started' | 'in_progress' | 'completed' | 'failed'
  progress: number
  maxProgress: number
  startedAt: number
  completedAt?: number
  rewards: QuestReward[]
}

export interface QuestReward {
  type: 'experience' | 'coins' | 'gems' | 'item'
  amount: number
  itemId?: string
}

export interface PetProgress {
  petId: string
  name: string
  level: number
  experience: number
  happiness: number
  hunger: number
  energy: number
  skills: PetSkill[]
  unlockedAt: number
  lastFed: number
  lastPlayed: number
}

export interface PetSkill {
  skillId: string
  name: string
  level: number
  experience: number
  maxLevel: number
}

export interface InventoryItem {
  itemId: string
  name: string
  type: string
  quantity: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  obtainedAt: number
}

export interface GameSettings {
  soundEnabled: boolean
  musicEnabled: boolean
  notificationsEnabled: boolean
  autoSave: boolean
  syncEnabled: boolean
  language: string
  theme: 'light' | 'dark' | 'auto'
  graphicsQuality: 'low' | 'medium' | 'high' | 'ultra'
}

export interface GameStatistics {
  totalPlayTime: number
  questsCompleted: number
  petsCollected: number
  achievementsUnlocked: number
  coinsEarned: number
  gemsEarned: number
  battlesWon: number
  battlesLost: number
  distanceTraveled: number
  itemsCrafted: number
}

export interface SyncConfig {
  enableAutoSync: boolean
  syncInterval: number
  enableConflictResolution: boolean
  enableCloudBackup: boolean
  maxSyncRetries: number
  syncTimeout: number
  enableCompression: boolean
  enableEncryption: boolean
  syncPriority: 'low' | 'medium' | 'high'
}

export interface SyncResult {
  success: boolean
  deviceId: string
  timestamp: number
  duration: number
  conflicts: SyncConflict[]
  dataSize: number
  error?: string
}

export interface SyncConflict {
  field: string
  localValue: any
  remoteValue: any
  resolution: 'local' | 'remote' | 'merge' | 'manual'
  timestamp: number
}

export interface ProgressSyncStats {
  totalSyncs: number
  successfulSyncs: number
  failedSyncs: number
  conflictsResolved: number
  averageSyncTime: number
  lastSyncTime: number
  dataTransferred: number
  compressionRatio: number
}

export class ProgressSyncManager {
  private static instance: ProgressSyncManager | null = null
  private eventManager: EventManager
  private deviceManager: DeviceManager
  private config: SyncConfig
  private isInitialized: boolean = false
  
  // Progress tracking
  private currentProgress: GameProgress | null = null
  private lastSyncTime: number = 0
  private syncQueue: Array<{
    deviceId: string
    progress: GameProgress
    timestamp: number
    priority: number
  }> = []
  
  // Statistics
  private stats: ProgressSyncStats
  private syncHistory: SyncResult[] = []
  private conflictHistory: SyncConflict[] = []
  
  // Sync management
  private syncTimer: NodeJS.Timeout | null = null
  private isSyncing: boolean = false
  private pendingSyncs: Map<string, Promise<SyncResult>> = new Map()

  constructor(eventManager: EventManager, deviceManager: DeviceManager) {
    this.eventManager = eventManager
    this.deviceManager = deviceManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeSystem()
  }

  public static getInstance(eventManager: EventManager, deviceManager: DeviceManager): ProgressSyncManager {
    if (!ProgressSyncManager.instance) {
      ProgressSyncManager.instance = new ProgressSyncManager(eventManager, deviceManager)
    }
    return ProgressSyncManager.instance
  }

  private getDefaultConfig(): SyncConfig {
    return {
      enableAutoSync: true,
      syncInterval: 30000, // 30 seconds
      enableConflictResolution: true,
      enableCloudBackup: true,
      maxSyncRetries: 3,
      syncTimeout: 10000, // 10 seconds
      enableCompression: true,
      enableEncryption: true,
      syncPriority: 'medium'
    }
  }

  private getDefaultStats(): ProgressSyncStats {
    return {
      totalSyncs: 0,
      successfulSyncs: 0,
      failedSyncs: 0,
      conflictsResolved: 0,
      averageSyncTime: 0,
      lastSyncTime: 0,
      dataTransferred: 0,
      compressionRatio: 0
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Progress Sync Manager initializing...', 'info')
      
      // Load current progress from localStorage
      this.loadCurrentProgress()
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Start sync timer
      this.startSyncTimer()
      
      this.log('Progress Sync Manager initialized', 'info')
      
      this.eventManager.emit('progress-sync:initialized', {
        config: this.config,
        currentProgress: this.currentProgress,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Progress Sync Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('progress-sync:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private loadCurrentProgress(): void {
    try {
      const savedProgress = localStorage.getItem('ai-pets-progress')
      if (savedProgress) {
        this.currentProgress = JSON.parse(savedProgress)
        this.log('Current progress loaded from localStorage', 'info')
      } else {
        // Create default progress
        this.currentProgress = this.createDefaultProgress()
        this.saveCurrentProgress()
        this.log('Default progress created', 'info')
      }
    } catch (error) {
      this.log(`Failed to load progress: ${error}`, 'error')
      this.currentProgress = this.createDefaultProgress()
    }
  }

  private createDefaultProgress(): GameProgress {
    return {
      playerId: this.generatePlayerId(),
      level: 1,
      experience: 0,
      coins: 100,
      gems: 10,
      achievements: [],
      quests: [],
      pets: [],
      inventory: [],
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        notificationsEnabled: true,
        autoSave: true,
        syncEnabled: true,
        language: 'en',
        theme: 'auto',
        graphicsQuality: 'medium'
      },
      statistics: {
        totalPlayTime: 0,
        questsCompleted: 0,
        petsCollected: 0,
        achievementsUnlocked: 0,
        coinsEarned: 0,
        gemsEarned: 0,
        battlesWon: 0,
        battlesLost: 0,
        distanceTraveled: 0,
        itemsCrafted: 0
      },
      lastPlayed: Date.now(),
      playTime: 0,
      version: '1.0.0'
    }
  }

  private generatePlayerId(): string {
    let playerId = localStorage.getItem('ai-pets-player-id')
    if (!playerId) {
      playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      localStorage.setItem('ai-pets-player-id', playerId)
    }
    return playerId
  }

  private setupEventListeners(): void {
    // Listen for device events
    this.eventManager.on('device-manager:device-registered', (data) => {
      this.handleDeviceRegistered(data.device)
    })

    this.eventManager.on('device-manager:device-active', (data) => {
      this.handleDeviceActive(data.device)
    })

    this.eventManager.on('device-manager:connection-restored', () => {
      this.handleConnectionRestored()
    })

    // Listen for game events
    this.eventManager.on('game:progress:updated', (data) => {
      this.handleProgressUpdated(data.progress)
    })

    this.eventManager.on('game:achievement:unlocked', (data) => {
      this.handleAchievementUnlocked(data.achievement)
    })

    this.eventManager.on('game:quest:completed', (data) => {
      this.handleQuestCompleted(data.quest)
    })

    this.eventManager.on('game:pet:leveled', (data) => {
      this.handlePetLeveled(data.pet)
    })
  }

  private startSyncTimer(): void {
    if (!this.config.enableAutoSync) return
    
    this.syncTimer = setInterval(() => {
      this.performAutoSync()
    }, this.config.syncInterval)
  }

  private handleDeviceRegistered(device: DeviceInfo): void {
    this.log(`Device registered: ${device.deviceName}`, 'info')
    
    // Sync with new device
    if (this.config.enableAutoSync) {
      setTimeout(() => {
        this.syncWithDevice(device.deviceId)
      }, 1000)
    }
  }

  private handleDeviceActive(device: DeviceInfo): void {
    this.log(`Device became active: ${device.deviceName}`, 'info')
    
    // Sync with active device
    if (this.config.enableAutoSync) {
      setTimeout(() => {
        this.syncWithDevice(device.deviceId)
      }, 500)
    }
  }

  private handleConnectionRestored(): void {
    this.log('Connection restored - triggering sync', 'info')
    
    // Sync with all devices after connection restore
    if (this.config.enableAutoSync) {
      setTimeout(() => {
        this.performAutoSync()
      }, 2000)
    }
  }

  private handleProgressUpdated(progress: GameProgress): void {
    this.currentProgress = progress
    this.saveCurrentProgress()
    
    this.log('Progress updated', 'info')
    
    // Queue sync with all devices
    this.queueSyncWithAllDevices()
  }

  private handleAchievementUnlocked(achievement: Achievement): void {
    if (this.currentProgress) {
      this.currentProgress.achievements.push(achievement)
      this.currentProgress.statistics.achievementsUnlocked++
      this.saveCurrentProgress()
      
      this.log(`Achievement unlocked: ${achievement.name}`, 'info')
      
      // Queue sync with all devices
      this.queueSyncWithAllDevices()
    }
  }

  private handleQuestCompleted(quest: QuestProgress): void {
    if (this.currentProgress) {
      const existingQuest = this.currentProgress.quests.find(q => q.questId === quest.questId)
      if (existingQuest) {
        existingQuest.status = quest.status
        existingQuest.completedAt = quest.completedAt
      } else {
        this.currentProgress.quests.push(quest)
      }
      
      this.currentProgress.statistics.questsCompleted++
      this.saveCurrentProgress()
      
      this.log(`Quest completed: ${quest.questId}`, 'info')
      
      // Queue sync with all devices
      this.queueSyncWithAllDevices()
    }
  }

  private handlePetLeveled(pet: PetProgress): void {
    if (this.currentProgress) {
      const existingPet = this.currentProgress.pets.find(p => p.petId === pet.petId)
      if (existingPet) {
        existingPet.level = pet.level
        existingPet.experience = pet.experience
      } else {
        this.currentProgress.pets.push(pet)
      }
      
      this.saveCurrentProgress()
      
      this.log(`Pet leveled: ${pet.name} (Level ${pet.level})`, 'info')
      
      // Queue sync with all devices
      this.queueSyncWithAllDevices()
    }
  }

  private performAutoSync(): void {
    if (this.isSyncing) return
    
    this.log('Performing auto sync...', 'info')
    
    const devices = this.deviceManager.getAllDevices()
    const activeDevices = devices.filter(d => d.isActive && d.syncStatus === 'synced')
    
    if (activeDevices.length === 0) {
      this.log('No active devices to sync with', 'info')
      return
    }
    
    this.isSyncing = true
    
    const syncPromises = activeDevices.map(device => 
      this.syncWithDevice(device.deviceId)
    )
    
    Promise.all(syncPromises).then(() => {
      this.isSyncing = false
      this.stats.lastSyncTime = Date.now()
      
      this.log('Auto sync completed', 'info')
      
      this.eventManager.emit('progress-sync:auto-sync-completed', {
        stats: this.stats,
        timestamp: Date.now()
      })
    }).catch(error => {
      this.isSyncing = false
      
      this.log(`Auto sync failed: ${error}`, 'error')
      
      this.eventManager.emit('progress-sync:auto-sync-failed', {
        error: error,
        timestamp: Date.now()
      })
    })
  }

  private queueSyncWithAllDevices(): void {
    const devices = this.deviceManager.getAllDevices()
    const activeDevices = devices.filter(d => d.isActive)
    
    activeDevices.forEach(device => {
      this.addToSyncQueue(device.deviceId, this.currentProgress!, 1) // High priority
    })
  }

  private addToSyncQueue(deviceId: string, progress: GameProgress, priority: number): void {
    // Remove existing entry for this device
    this.syncQueue = this.syncQueue.filter(item => item.deviceId !== deviceId)
    
    // Add new entry
    this.syncQueue.push({
      deviceId,
      progress,
      timestamp: Date.now(),
      priority
    })
    
    // Sort by priority (higher priority first)
    this.syncQueue.sort((a, b) => b.priority - a.priority)
    
    // Process queue
    this.processSyncQueue()
  }

  private processSyncQueue(): void {
    if (this.syncQueue.length === 0) return
    
    const nextSync = this.syncQueue.shift()
    if (nextSync) {
      this.syncWithDevice(nextSync.deviceId, nextSync.progress)
    }
  }

  private syncWithDevice(deviceId: string, progress?: GameProgress): Promise<SyncResult> {
    // Check if sync is already pending for this device
    if (this.pendingSyncs.has(deviceId)) {
      return this.pendingSyncs.get(deviceId)!
    }
    
    const syncPromise = this.performSync(deviceId, progress)
    this.pendingSyncs.set(deviceId, syncPromise)
    
    syncPromise.finally(() => {
      this.pendingSyncs.delete(deviceId)
    })
    
    return syncPromise
  }

  private performSync(deviceId: string, progress?: GameProgress): Promise<SyncResult> {
    return new Promise((resolve, reject) => {
      const startTime = Date.now()
      const device = this.deviceManager.getDevice(deviceId)
      
      if (!device) {
        reject(new Error(`Device not found: ${deviceId}`))
        return
      }
      
      const syncProgress = progress || this.currentProgress
      if (!syncProgress) {
        reject(new Error('No progress data to sync'))
        return
      }
      
      try {
        // Update device sync status
        device.syncStatus = 'syncing'
        
        // Simulate sync process
        setTimeout(() => {
          const duration = Date.now() - startTime
          const dataSize = JSON.stringify(syncProgress).length
          
          // Check for conflicts
          const conflicts = this.detectConflicts(deviceId, syncProgress)
          
          if (conflicts.length > 0) {
            device.syncStatus = 'conflict'
            
            const result: SyncResult = {
              success: false,
              deviceId,
              timestamp: Date.now(),
              duration,
              conflicts,
              dataSize,
              error: 'Conflicts detected'
            }
            
            this.stats.failedSyncs++
            this.syncHistory.push(result)
            
            this.log(`Sync conflicts detected for ${device.deviceName}`, 'warn')
            
            this.eventManager.emit('progress-sync:conflicts-detected', {
              device,
              conflicts,
              timestamp: Date.now()
            })
            
            resolve(result)
          } else {
            device.syncStatus = 'synced'
            
            const result: SyncResult = {
              success: true,
              deviceId,
              timestamp: Date.now(),
              duration,
              conflicts: [],
              dataSize
            }
            
            this.stats.successfulSyncs++
            this.syncHistory.push(result)
            
            // Update sync data
            const syncData = this.deviceManager.getDeviceSyncData(deviceId)
            if (syncData) {
              syncData.gameState = syncProgress
              syncData.lastSyncTime = Date.now()
              syncData.syncVersion++
            }
            
            this.log(`Progress synced with ${device.deviceName}`, 'info')
            
            this.eventManager.emit('progress-sync:device-synced', {
              device,
              result,
              timestamp: Date.now()
            })
            
            resolve(result)
          }
          
          // Update stats
          this.updateStats()
          
        }, Math.random() * 2000 + 1000) // Simulate sync time
        
      } catch (error) {
        device.syncStatus = 'error'
        
        const duration = Date.now() - startTime
        
        const result: SyncResult = {
          success: false,
          deviceId,
          timestamp: Date.now(),
          duration,
          conflicts: [],
          dataSize: 0,
          error: error instanceof Error ? error.message : String(error)
        }
        
        this.stats.failedSyncs++
        this.syncHistory.push(result)
        
        this.log(`Sync failed for ${device.deviceName}: ${error}`, 'error')
        
        this.eventManager.emit('progress-sync:device-sync-failed', {
          device,
          error: error,
          timestamp: Date.now()
        })
        
        reject(error)
      }
    })
  }

  private detectConflicts(deviceId: string, localProgress: GameProgress): SyncConflict[] {
    const conflicts: SyncConflict[] = []
    const remoteSyncData = this.deviceManager.getDeviceSyncData(deviceId)
    
    if (!remoteSyncData || !remoteSyncData.gameState) {
      return conflicts
    }
    
    const remoteProgress = remoteSyncData.gameState as GameProgress
    
    // Check for conflicts in key fields
    const fieldsToCheck = [
      'level', 'experience', 'coins', 'gems',
      'achievements', 'quests', 'pets', 'inventory'
    ]
    
    fieldsToCheck.forEach(field => {
      const localValue = (localProgress as any)[field]
      const remoteValue = (remoteProgress as any)[field]
      
      if (this.hasConflict(localValue, remoteValue)) {
        conflicts.push({
          field,
          localValue,
          remoteValue,
          resolution: 'manual',
          timestamp: Date.now()
        })
      }
    })
    
    return conflicts
  }

  private hasConflict(localValue: any, remoteValue: any): boolean {
    if (localValue === remoteValue) return false
    
    if (Array.isArray(localValue) && Array.isArray(remoteValue)) {
      return localValue.length !== remoteValue.length ||
             JSON.stringify(localValue) !== JSON.stringify(remoteValue)
    }
    
    return true
  }

  private updateStats(): void {
    this.stats.totalSyncs = this.syncHistory.length
    
    // Calculate average sync time
    if (this.syncHistory.length > 0) {
      const totalTime = this.syncHistory.reduce((sum, sync) => sum + sync.duration, 0)
      this.stats.averageSyncTime = totalTime / this.syncHistory.length
    }
    
    // Calculate data transferred
    this.stats.dataTransferred = this.syncHistory.reduce((sum, sync) => sum + sync.dataSize, 0)
    
    // Calculate compression ratio (simulated)
    this.stats.compressionRatio = 0.7 // 70% compression
    
    // Count conflicts resolved
    this.stats.conflictsResolved = this.conflictHistory.length
  }

  private saveCurrentProgress(): void {
    if (this.currentProgress) {
      try {
        localStorage.setItem('ai-pets-progress', JSON.stringify(this.currentProgress))
        this.log('Progress saved to localStorage', 'debug')
      } catch (error) {
        this.log(`Failed to save progress: ${error}`, 'error')
      }
    }
  }

  // Public API methods
  public getCurrentProgress(): GameProgress | null {
    return this.currentProgress ? { ...this.currentProgress } : null
  }

  public updateProgress(progress: Partial<GameProgress>): void {
    if (this.currentProgress) {
      this.currentProgress = { ...this.currentProgress, ...progress }
      this.saveCurrentProgress()
      
      this.eventManager.emit('progress-sync:progress-updated', {
        progress: this.currentProgress,
        timestamp: Date.now()
      })
      
      // Queue sync with all devices
      this.queueSyncWithAllDevices()
    }
  }

  public getStats(): ProgressSyncStats {
    return { ...this.stats }
  }

  public getSyncHistory(): SyncResult[] {
    return [...this.syncHistory]
  }

  public getConflictHistory(): SyncConflict[] {
    return [...this.conflictHistory]
  }

  public getConfig(): SyncConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<SyncConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('progress-sync:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public forceSyncWithDevice(deviceId: string): Promise<SyncResult> {
    return this.syncWithDevice(deviceId)
  }

  public forceSyncWithAllDevices(): Promise<SyncResult[]> {
    const devices = this.deviceManager.getAllDevices()
    const syncPromises = devices.map(device => 
      this.syncWithDevice(device.deviceId)
    )
    
    return Promise.all(syncPromises)
  }

  public resolveConflict(conflict: SyncConflict, resolution: 'local' | 'remote' | 'merge'): void {
    conflict.resolution = resolution
    
    this.conflictHistory.push(conflict)
    
    this.log(`Conflict resolved: ${conflict.field} (${resolution})`, 'info')
    
    this.eventManager.emit('progress-sync:conflict-resolved', {
      conflict,
      resolution,
      timestamp: Date.now()
    })
    
    // Retry sync after conflict resolution
    setTimeout(() => {
      this.syncWithDevice(conflict.deviceId || '')
    }, 1000)
  }

  public resetStats(): void {
    this.stats = this.getDefaultStats()
    this.syncHistory = []
    this.conflictHistory = []
    
    this.log('Progress sync statistics reset', 'info')
    
    this.eventManager.emit('progress-sync:stats-reset', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[ProgressSyncManager] ${message}`)
    
    this.eventManager.emit('progress-sync:log', {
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
    
    this.pendingSyncs.clear()
    
    this.eventManager.emit('progress-sync:destroyed', {
      timestamp: Date.now()
    })
    
    ProgressSyncManager.instance = null
  }
}
