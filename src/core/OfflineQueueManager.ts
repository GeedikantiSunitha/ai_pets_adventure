import { EventManager } from './EventManager'

export interface OfflineAction {
  id: string
  type: 'player-move' | 'player-action' | 'chat-message' | 'game-state' | 'system'
  action: string
  data: any
  timestamp: number
  sequence: number
  priority: 'critical' | 'high' | 'normal' | 'low'
  retryCount: number
  maxRetries: number
  expiresAt?: number
}

export interface OfflineQueueConfig {
  maxQueueSize: number
  maxRetries: number
  retryDelay: number
  expirationTime: number
  enableCompression: boolean
  enableLogging: boolean
  syncBatchSize: number
  syncInterval: number
}

export interface OfflineQueueStats {
  totalActions: number
  actionsQueued: number
  actionsSynced: number
  actionsFailed: number
  actionsExpired: number
  queueSize: number
  lastSyncTime: number
  offlineDuration: number
  isOffline: boolean
}

export interface SyncResult {
  success: boolean
  syncedCount: number
  failedCount: number
  errors: string[]
}

export class OfflineQueueManager {
  private static instance: OfflineQueueManager
  private eventManager: EventManager
  private config: OfflineQueueConfig
  private actionQueue: OfflineAction[] = []
  private isOffline: boolean = false
  private offlineStartTime: number = 0
  private stats: OfflineQueueStats
  private syncTimer: NodeJS.Timeout | null = null
  private actionIdCounter: number = 0
  private lastSyncTime: number = 0

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    
    this.initializeOfflineQueue()
  }

  public static getInstance(eventManager?: EventManager): OfflineQueueManager {
    if (!OfflineQueueManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first OfflineQueueManager instantiation')
      }
      OfflineQueueManager.instance = new OfflineQueueManager(eventManager)
    }
    return OfflineQueueManager.instance
  }

  private getDefaultConfig(): OfflineQueueConfig {
    return {
      maxQueueSize: 1000,
      maxRetries: 3,
      retryDelay: 2000,
      expirationTime: 300000, // 5 minutes
      enableCompression: true,
      enableLogging: true,
      syncBatchSize: 50,
      syncInterval: 5000 // 5 seconds
    }
  }

  private getDefaultStats(): OfflineQueueStats {
    return {
      totalActions: 0,
      actionsQueued: 0,
      actionsSynced: 0,
      actionsFailed: 0,
      actionsExpired: 0,
      queueSize: 0,
      lastSyncTime: 0,
      offlineDuration: 0,
      isOffline: false
    }
  }

  private initializeOfflineQueue(): void {
    try {
      this.setupOfflineDetection()
      this.startSyncTimer()
      
      this.log('Offline Queue Manager initialized', 'info')
      
      this.eventManager.emit('offline-queue:initialized', {
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Offline Queue Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('offline-queue:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupOfflineDetection(): void {
    // Browser online/offline events
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.handleOnline()
      })

      window.addEventListener('offline', () => {
        this.handleOffline()
      })

      // Initial state
      this.isOffline = !navigator.onLine
      if (this.isOffline) {
        this.handleOffline()
      }
    }
  }

  private handleOffline(): void {
    if (!this.isOffline) {
      this.isOffline = true
      this.offlineStartTime = Date.now()
      this.stats.isOffline = true
      
      this.log('Device went offline, actions will be queued', 'warn')
      
      this.eventManager.emit('offline-queue:offline', {
        timestamp: Date.now()
      })
    }
  }

  private handleOnline(): void {
    if (this.isOffline) {
      this.isOffline = false
      this.stats.offlineDuration = Date.now() - this.offlineStartTime
      this.stats.isOffline = false
      
      this.log(`Device came online after ${Math.floor(this.stats.offlineDuration / 1000)}s offline`, 'info')
      
      this.eventManager.emit('offline-queue:online', {
        offlineDuration: this.stats.offlineDuration,
        queuedActions: this.actionQueue.length,
        timestamp: Date.now()
      })

      // Trigger immediate sync
      this.syncQueuedActions()
    }
  }

  public queueAction(action: Omit<OfflineAction, 'id' | 'timestamp' | 'sequence' | 'retryCount'>): boolean {
    try {
      const offlineAction: OfflineAction = {
        ...action,
        id: this.generateActionId(),
        timestamp: Date.now(),
        sequence: this.actionIdCounter++,
        retryCount: 0,
        maxRetries: action.maxRetries || this.config.maxRetries,
        expiresAt: action.expiresAt || (Date.now() + this.config.expirationTime)
      }

      // Remove expired actions
      this.removeExpiredActions()

      // Check queue size limit
      if (this.actionQueue.length >= this.config.maxQueueSize) {
        this.log(`Queue full (${this.config.maxQueueSize}), removing oldest action`, 'warn')
        const removed = this.actionQueue.shift()
        if (removed) {
          this.stats.actionsExpired++
        }
      }

      this.actionQueue.push(offlineAction)
      this.stats.totalActions++
      this.stats.actionsQueued++
      this.stats.queueSize = this.actionQueue.length

      this.log(`Action queued: ${offlineAction.type} (queue size: ${this.actionQueue.length})`, 'info')
      
      this.eventManager.emit('offline-queue:action:queued', {
        action: offlineAction,
        queueSize: this.actionQueue.length,
        timestamp: Date.now()
      })

      // If online, try to sync immediately
      if (!this.isOffline) {
        this.syncQueuedActions()
      }

      return true
    } catch (error) {
      this.log(`Failed to queue action: ${error}`, 'error')
      return false
    }
  }

  public async syncQueuedActions(): Promise<SyncResult> {
    if (this.isOffline || this.actionQueue.length === 0) {
      return {
        success: true,
        syncedCount: 0,
        failedCount: 0,
        errors: []
      }
    }

    try {
      this.log(`Starting sync of ${this.actionQueue.length} queued actions`, 'info')
      
      const actionsToSync = this.actionQueue.slice(0, this.config.syncBatchSize)
      const syncResult: SyncResult = {
        success: true,
        syncedCount: 0,
        failedCount: 0,
        errors: []
      }

      for (const action of actionsToSync) {
        try {
          const success = await this.syncSingleAction(action)
          if (success) {
            this.removeActionFromQueue(action.id)
            syncResult.syncedCount++
            this.stats.actionsSynced++
          } else {
            action.retryCount++
            if (action.retryCount >= action.maxRetries) {
              this.log(`Action ${action.id} exceeded max retries, removing`, 'warn')
              this.removeActionFromQueue(action.id)
              syncResult.failedCount++
              this.stats.actionsFailed++
            } else {
              syncResult.errors.push(`Action ${action.id} sync failed, will retry`)
            }
          }
        } catch (error) {
          action.retryCount++
          syncResult.errors.push(`Action ${action.id} sync error: ${error}`)
          
          if (action.retryCount >= action.maxRetries) {
            this.removeActionFromQueue(action.id)
            syncResult.failedCount++
            this.stats.actionsFailed++
          }
        }
      }

      this.stats.lastSyncTime = Date.now()
      this.stats.queueSize = this.actionQueue.length

      this.log(`Sync completed: ${syncResult.syncedCount} synced, ${syncResult.failedCount} failed`, 'info')
      
      this.eventManager.emit('offline-queue:sync:completed', {
        result: syncResult,
        remainingQueueSize: this.actionQueue.length,
        timestamp: Date.now()
      })

      return syncResult
    } catch (error) {
      this.log(`Failed to sync queued actions: ${error}`, 'error')
      return {
        success: false,
        syncedCount: 0,
        failedCount: this.actionQueue.length,
        errors: [`Sync failed: ${error}`]
      }
    }
  }

  private async syncSingleAction(action: OfflineAction): Promise<boolean> {
    try {
      // Emit the action to be handled by the appropriate system
      this.eventManager.emit('offline-queue:action:sync', {
        action,
        timestamp: Date.now()
      })

      // Simulate network delay for testing
      await new Promise(resolve => setTimeout(resolve, 100))

      this.log(`Action synced: ${action.type} - ${action.action}`, 'info')
      return true
    } catch (error) {
      this.log(`Failed to sync action ${action.id}: ${error}`, 'error')
      return false
    }
  }

  private removeActionFromQueue(actionId: string): void {
    const index = this.actionQueue.findIndex(action => action.id === actionId)
    if (index !== -1) {
      this.actionQueue.splice(index, 1)
      this.stats.queueSize = this.actionQueue.length
    }
  }

  private removeExpiredActions(): void {
    const now = Date.now()
    const initialLength = this.actionQueue.length
    
    this.actionQueue = this.actionQueue.filter(action => {
      if (action.expiresAt && action.expiresAt < now) {
        this.stats.actionsExpired++
        return false
      }
      return true
    })

    const removedCount = initialLength - this.actionQueue.length
    if (removedCount > 0) {
      this.log(`Removed ${removedCount} expired actions`, 'info')
      this.stats.queueSize = this.actionQueue.length
    }
  }

  private startSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
    }

    this.syncTimer = setInterval(() => {
      if (!this.isOffline && this.actionQueue.length > 0) {
        this.syncQueuedActions()
      }
    }, this.config.syncInterval)
  }

  private stopSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  private generateActionId(): string {
    return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  public getQueuedActions(): OfflineAction[] {
    return [...this.actionQueue]
  }

  public getQueueStats(): OfflineQueueStats {
    this.stats.queueSize = this.actionQueue.length
    return { ...this.stats }
  }

  public isDeviceOffline(): boolean {
    return this.isOffline
  }

  public getOfflineDuration(): number {
    if (this.isOffline) {
      return Date.now() - this.offlineStartTime
    }
    return this.stats.offlineDuration
  }

  public clearQueue(): void {
    const clearedCount = this.actionQueue.length
    this.actionQueue = []
    this.stats.queueSize = 0
    
    this.log(`Cleared ${clearedCount} actions from queue`, 'info')
    
    this.eventManager.emit('offline-queue:cleared', {
      clearedCount,
      timestamp: Date.now()
    })
  }

  public updateConfig(newConfig: Partial<OfflineQueueConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart sync timer if interval changed
    if (newConfig.syncInterval) {
      this.startSyncTimer()
    }
    
    this.log('Configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[OfflineQueueManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopSyncTimer()
    this.actionQueue = []
    this.stats = this.getDefaultStats()
    
    this.log('Offline Queue Manager destroyed', 'info')
  }
}
