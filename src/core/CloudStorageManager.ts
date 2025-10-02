import { EventManager } from './EventManager'
import { DeviceManager } from './DeviceManager'
import { ProgressSyncManager, GameProgress } from './ProgressSyncManager'

export interface CloudStorageConfig {
  enableCloudStorage: boolean
  storageProvider: 'localStorage' | 'indexedDB' | 'cloud' | 'hybrid'
  maxStorageSize: number // in MB
  enableCompression: boolean
  enableEncryption: boolean
  backupInterval: number
  maxBackups: number
  enableOfflineMode: boolean
  syncOnConnection: boolean
}

export interface CloudBackup {
  id: string
  timestamp: number
  deviceId: string
  progress: GameProgress
  size: number
  checksum: string
  version: string
  isCompressed: boolean
  isEncrypted: boolean
}

export interface StorageStats {
  totalBackups: number
  totalStorageUsed: number
  lastBackupTime: number
  backupSuccessRate: number
  averageBackupSize: number
  compressionRatio: number
  encryptionEnabled: boolean
  offlineBackups: number
  cloudBackups: number
}

export interface StorageOperation {
  id: string
  type: 'backup' | 'restore' | 'sync' | 'delete'
  status: 'pending' | 'in_progress' | 'completed' | 'failed'
  timestamp: number
  duration?: number
  error?: string
  dataSize?: number
}

export class CloudStorageManager {
  private static instance: CloudStorageManager | null = null
  private eventManager: EventManager
  private deviceManager: DeviceManager
  private progressSyncManager: ProgressSyncManager
  private config: CloudStorageConfig
  private isInitialized: boolean = false
  
  // Storage management
  private backups: Map<string, CloudBackup> = new Map()
  private operations: Map<string, StorageOperation> = new Map()
  private backupTimer: NodeJS.Timeout | null = null
  
  // Statistics
  private stats: StorageStats
  private operationHistory: StorageOperation[] = []
  
  // Storage providers
  private localStorageProvider: LocalStorageProvider
  private indexedDBProvider: IndexedDBProvider
  private cloudProvider: CloudProvider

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
    
    // Initialize storage providers
    this.localStorageProvider = new LocalStorageProvider()
    this.indexedDBProvider = new IndexedDBProvider()
    this.cloudProvider = new CloudProvider()
    
    this.initializeSystem()
  }

  public static getInstance(
    eventManager: EventManager,
    deviceManager: DeviceManager,
    progressSyncManager: ProgressSyncManager
  ): CloudStorageManager {
    if (!CloudStorageManager.instance) {
      CloudStorageManager.instance = new CloudStorageManager(
        eventManager,
        deviceManager,
        progressSyncManager
      )
    }
    return CloudStorageManager.instance
  }

  private getDefaultConfig(): CloudStorageConfig {
    return {
      enableCloudStorage: true,
      storageProvider: 'hybrid',
      maxStorageSize: 100, // 100 MB
      enableCompression: true,
      enableEncryption: true,
      backupInterval: 300000, // 5 minutes
      maxBackups: 10,
      enableOfflineMode: true,
      syncOnConnection: true
    }
  }

  private getDefaultStats(): StorageStats {
    return {
      totalBackups: 0,
      totalStorageUsed: 0,
      lastBackupTime: 0,
      backupSuccessRate: 0,
      averageBackupSize: 0,
      compressionRatio: 0,
      encryptionEnabled: false,
      offlineBackups: 0,
      cloudBackups: 0
    }
  }

  private initializeSystem(): void {
    try {
      this.log('Cloud Storage Manager initializing...', 'info')
      
      // Load existing backups
      this.loadBackups()
      
      // Setup event listeners
      this.setupEventListeners()
      
      // Start backup timer
      this.startBackupTimer()
      
      this.log('Cloud Storage Manager initialized', 'info')
      
      this.eventManager.emit('cloud-storage:initialized', {
        config: this.config,
        stats: this.stats,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Cloud Storage Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('cloud-storage:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private loadBackups(): void {
    try {
      // Load from localStorage
      const savedBackups = localStorage.getItem('ai-pets-backups')
      if (savedBackups) {
        const backupData = JSON.parse(savedBackups)
        this.backups = new Map(backupData)
        this.log(`Loaded ${this.backups.size} backups from localStorage`, 'info')
      }
      
      // Load from IndexedDB
      this.indexedDBProvider.loadBackups().then(backups => {
        backups.forEach(backup => {
          this.backups.set(backup.id, backup)
        })
        this.log(`Loaded ${backups.length} backups from IndexedDB`, 'info')
      }).catch(error => {
        this.log(`Failed to load backups from IndexedDB: ${error}`, 'error')
      })
      
      // Load from cloud
      if (this.config.enableCloudStorage) {
        this.cloudProvider.loadBackups().then(backups => {
          backups.forEach(backup => {
            this.backups.set(backup.id, backup)
          })
          this.log(`Loaded ${backups.length} backups from cloud`, 'info')
        }).catch(error => {
          this.log(`Failed to load backups from cloud: ${error}`, 'error')
        })
      }
      
    } catch (error) {
      this.log(`Failed to load backups: ${error}`, 'error')
    }
  }

  private setupEventListeners(): void {
    // Listen for progress updates
    this.eventManager.on('progress-sync:progress-updated', (data) => {
      this.handleProgressUpdated(data.progress)
    })

    this.eventManager.on('progress-sync:device-synced', (data) => {
      this.handleDeviceSynced(data.device)
    })

    // Listen for connection events
    this.eventManager.on('device-manager:connection-restored', () => {
      this.handleConnectionRestored()
    })

    this.eventManager.on('device-manager:connection-lost', () => {
      this.handleConnectionLost()
    })

    // Listen for visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.handleAppHidden()
      } else {
        this.handleAppVisible()
      }
    })
  }

  private startBackupTimer(): void {
    if (!this.config.enableCloudStorage) return
    
    this.backupTimer = setInterval(() => {
      this.performScheduledBackup()
    }, this.config.backupInterval)
  }

  private handleProgressUpdated(progress: GameProgress): void {
    this.log('Progress updated - scheduling backup', 'info')
    
    // Schedule immediate backup for important updates
    setTimeout(() => {
      this.createBackup(progress, 'progress-update')
    }, 1000)
  }

  private handleDeviceSynced(device: any): void {
    this.log(`Device synced: ${device.deviceName} - scheduling backup`, 'info')
    
    // Schedule backup after device sync
    setTimeout(() => {
      const progress = this.progressSyncManager.getCurrentProgress()
      if (progress) {
        this.createBackup(progress, 'device-sync')
      }
    }, 2000)
  }

  private handleConnectionRestored(): void {
    this.log('Connection restored - syncing with cloud', 'info')
    
    if (this.config.syncOnConnection) {
      setTimeout(() => {
        this.syncWithCloud()
      }, 3000)
    }
  }

  private handleConnectionLost(): void {
    this.log('Connection lost - enabling offline mode', 'warn')
    
    // Continue with local storage only
    this.config.enableOfflineMode = true
  }

  private handleAppHidden(): void {
    this.log('App hidden - creating backup', 'info')
    
    // Create backup when app is hidden
    const progress = this.progressSyncManager.getCurrentProgress()
    if (progress) {
      this.createBackup(progress, 'app-hidden')
    }
  }

  private handleAppVisible(): void {
    this.log('App visible - checking for cloud updates', 'info')
    
    // Check for cloud updates when app becomes visible
    if (this.config.enableCloudStorage) {
      setTimeout(() => {
        this.checkForCloudUpdates()
      }, 1000)
    }
  }

  private performScheduledBackup(): void {
    this.log('Performing scheduled backup', 'info')
    
    const progress = this.progressSyncManager.getCurrentProgress()
    if (progress) {
      this.createBackup(progress, 'scheduled')
    }
  }

  private createBackup(progress: GameProgress, reason: string): Promise<CloudBackup> {
    return new Promise((resolve, reject) => {
      const operationId = `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      const operation: StorageOperation = {
        id: operationId,
        type: 'backup',
        status: 'in_progress',
        timestamp: Date.now()
      }
      
      this.operations.set(operationId, operation)
      
      try {
        const currentDevice = this.deviceManager.getCurrentDevice()
        if (!currentDevice) {
          throw new Error('No current device found')
        }
        
        // Create backup object
        const backup: CloudBackup = {
          id: operationId,
          timestamp: Date.now(),
          deviceId: currentDevice.deviceId,
          progress: { ...progress },
          size: 0,
          checksum: '',
          version: progress.version,
          isCompressed: this.config.enableCompression,
          isEncrypted: this.config.enableEncryption
        }
        
        // Calculate size and checksum
        const progressString = JSON.stringify(progress)
        backup.size = progressString.length
        backup.checksum = this.calculateChecksum(progressString)
        
        // Store backup
        this.storeBackup(backup).then(() => {
          this.backups.set(backup.id, backup)
          
          // Update operation
          operation.status = 'completed'
          operation.duration = Date.now() - operation.timestamp
          operation.dataSize = backup.size
          
          // Update stats
          this.updateStats()
          
          this.log(`Backup created: ${backup.id} (${reason})`, 'info')
          
          this.eventManager.emit('cloud-storage:backup-created', {
            backup,
            reason,
            timestamp: Date.now()
          })
          
          resolve(backup)
        }).catch(error => {
          operation.status = 'failed'
          operation.error = error.message
          operation.duration = Date.now() - operation.timestamp
          
          this.log(`Backup failed: ${error}`, 'error')
          
          this.eventManager.emit('cloud-storage:backup-failed', {
            error: error,
            reason,
            timestamp: Date.now()
          })
          
          reject(error)
        })
        
      } catch (error) {
        operation.status = 'failed'
        operation.error = error instanceof Error ? error.message : String(error)
        operation.duration = Date.now() - operation.timestamp
        
        this.log(`Backup error: ${error}`, 'error')
        reject(error)
      }
    })
  }

  private storeBackup(backup: CloudBackup): Promise<void> {
    const promises: Promise<void>[] = []
    
    // Store in localStorage
    promises.push(this.localStorageProvider.storeBackup(backup))
    
    // Store in IndexedDB
    promises.push(this.indexedDBProvider.storeBackup(backup))
    
    // Store in cloud if enabled
    if (this.config.enableCloudStorage) {
      promises.push(this.cloudProvider.storeBackup(backup))
    }
    
    return Promise.all(promises).then(() => {
      // Update localStorage with backup list
      const backupList = Array.from(this.backups.entries())
      localStorage.setItem('ai-pets-backups', JSON.stringify(backupList))
    })
  }

  private calculateChecksum(data: string): string {
    // Simple checksum calculation (in production, use crypto.subtle)
    let hash = 0
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return hash.toString(16)
  }

  private syncWithCloud(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.log('Syncing with cloud storage', 'info')
      
      if (!this.config.enableCloudStorage) {
        resolve()
        return
      }
      
      this.cloudProvider.syncBackups().then(() => {
        this.log('Cloud sync completed', 'info')
        
        this.eventManager.emit('cloud-storage:cloud-sync-completed', {
          timestamp: Date.now()
        })
        
        resolve()
      }).catch(error => {
        this.log(`Cloud sync failed: ${error}`, 'error')
        
        this.eventManager.emit('cloud-storage:cloud-sync-failed', {
          error: error,
          timestamp: Date.now()
        })
        
        reject(error)
      })
    })
  }

  private checkForCloudUpdates(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.log('Checking for cloud updates', 'info')
      
      if (!this.config.enableCloudStorage) {
        resolve()
        return
      }
      
      this.cloudProvider.checkForUpdates().then(updates => {
        if (updates.length > 0) {
          this.log(`Found ${updates.length} cloud updates`, 'info')
          
          this.eventManager.emit('cloud-storage:updates-available', {
            updates,
            timestamp: Date.now()
          })
        }
        
        resolve()
      }).catch(error => {
        this.log(`Failed to check for cloud updates: ${error}`, 'error')
        reject(error)
      })
    })
  }

  private updateStats(): void {
    this.stats.totalBackups = this.backups.size
    this.stats.lastBackupTime = Math.max(...Array.from(this.backups.values()).map(b => b.timestamp))
    
    // Calculate total storage used
    this.stats.totalStorageUsed = Array.from(this.backups.values())
      .reduce((sum, backup) => sum + backup.size, 0)
    
    // Calculate average backup size
    if (this.backups.size > 0) {
      this.stats.averageBackupSize = this.stats.totalStorageUsed / this.backups.size
    }
    
    // Calculate success rate
    const completedOperations = this.operationHistory.filter(op => op.status === 'completed')
    const totalOperations = this.operationHistory.length
    
    if (totalOperations > 0) {
      this.stats.backupSuccessRate = (completedOperations.length / totalOperations) * 100
    }
    
    // Count offline vs cloud backups
    this.stats.offlineBackups = Array.from(this.backups.values())
      .filter(backup => !backup.isEncrypted).length
    
    this.stats.cloudBackups = Array.from(this.backups.values())
      .filter(backup => backup.isEncrypted).length
    
    this.stats.encryptionEnabled = this.config.enableEncryption
    this.stats.compressionRatio = this.config.enableCompression ? 0.7 : 1.0
  }

  // Public API methods
  public getBackups(): CloudBackup[] {
    return Array.from(this.backups.values()).sort((a, b) => b.timestamp - a.timestamp)
  }

  public getBackup(backupId: string): CloudBackup | undefined {
    return this.backups.get(backupId)
  }

  public getStats(): StorageStats {
    return { ...this.stats }
  }

  public getOperations(): StorageOperation[] {
    return [...this.operationHistory]
  }

  public getConfig(): CloudStorageConfig {
    return { ...this.config }
  }

  public updateConfig(newConfig: Partial<CloudStorageConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    this.eventManager.emit('cloud-storage:config-updated', {
      config: this.config,
      timestamp: Date.now()
    })
  }

  public restoreBackup(backupId: string): Promise<GameProgress> {
    return new Promise((resolve, reject) => {
      const backup = this.backups.get(backupId)
      if (!backup) {
        reject(new Error(`Backup not found: ${backupId}`))
        return
      }
      
      const operationId = `restore_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      const operation: StorageOperation = {
        id: operationId,
        type: 'restore',
        status: 'in_progress',
        timestamp: Date.now()
      }
      
      this.operations.set(operationId, operation)
      
      try {
        // Restore progress
        this.progressSyncManager.updateProgress(backup.progress)
        
        operation.status = 'completed'
        operation.duration = Date.now() - operation.timestamp
        
        this.log(`Backup restored: ${backupId}`, 'info')
        
        this.eventManager.emit('cloud-storage:backup-restored', {
          backup,
          timestamp: Date.now()
        })
        
        resolve(backup.progress)
        
      } catch (error) {
        operation.status = 'failed'
        operation.error = error instanceof Error ? error.message : String(error)
        operation.duration = Date.now() - operation.timestamp
        
        this.log(`Backup restore failed: ${error}`, 'error')
        reject(error)
      }
    })
  }

  public deleteBackup(backupId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const backup = this.backups.get(backupId)
      if (!backup) {
        reject(new Error(`Backup not found: ${backupId}`))
        return
      }
      
      const operationId = `delete_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      const operation: StorageOperation = {
        id: operationId,
        type: 'delete',
        status: 'in_progress',
        timestamp: Date.now()
      }
      
      this.operations.set(operationId, operation)
      
      try {
        // Delete from all storage providers
        const promises: Promise<void>[] = [
          this.localStorageProvider.deleteBackup(backupId),
          this.indexedDBProvider.deleteBackup(backupId)
        ]
        
        if (this.config.enableCloudStorage) {
          promises.push(this.cloudProvider.deleteBackup(backupId))
        }
        
        Promise.all(promises).then(() => {
          this.backups.delete(backupId)
          
          operation.status = 'completed'
          operation.duration = Date.now() - operation.timestamp
          
          this.log(`Backup deleted: ${backupId}`, 'info')
          
          this.eventManager.emit('cloud-storage:backup-deleted', {
            backup,
            timestamp: Date.now()
          })
          
          resolve()
        }).catch(error => {
          operation.status = 'failed'
          operation.error = error.message
          operation.duration = Date.now() - operation.timestamp
          
          this.log(`Backup delete failed: ${error}`, 'error')
          reject(error)
        })
        
      } catch (error) {
        operation.status = 'failed'
        operation.error = error instanceof Error ? error.message : String(error)
        operation.duration = Date.now() - operation.timestamp
        
        this.log(`Backup delete error: ${error}`, 'error')
        reject(error)
      }
    })
  }

  public cleanupOldBackups(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.log('Cleaning up old backups', 'info')
      
      const backups = Array.from(this.backups.values())
        .sort((a, b) => b.timestamp - a.timestamp)
      
      if (backups.length <= this.config.maxBackups) {
        resolve()
        return
      }
      
      const backupsToDelete = backups.slice(this.config.maxBackups)
      const deletePromises = backupsToDelete.map(backup => 
        this.deleteBackup(backup.id)
      )
      
      Promise.all(deletePromises).then(() => {
        this.log(`Cleaned up ${backupsToDelete.length} old backups`, 'info')
        resolve()
      }).catch(error => {
        this.log(`Cleanup failed: ${error}`, 'error')
        reject(error)
      })
    })
  }

  public forceBackup(): Promise<CloudBackup> {
    const progress = this.progressSyncManager.getCurrentProgress()
    if (!progress) {
      return Promise.reject(new Error('No progress data to backup'))
    }
    
    return this.createBackup(progress, 'manual')
  }

  public resetStats(): void {
    this.stats = this.getDefaultStats()
    this.operationHistory = []
    
    this.log('Cloud storage statistics reset', 'info')
    
    this.eventManager.emit('cloud-storage:stats-reset', {
      timestamp: Date.now()
    })
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug' = 'info'): void {
    const timestamp = new Date().toISOString()
    console.log(`[CloudStorageManager] ${message}`)
    
    this.eventManager.emit('cloud-storage:log', {
      message,
      level,
      timestamp
    })
  }

  public destroy(): void {
    if (this.backupTimer) {
      clearInterval(this.backupTimer)
      this.backupTimer = null
    }
    
    this.eventManager.emit('cloud-storage:destroyed', {
      timestamp: Date.now()
    })
    
    CloudStorageManager.instance = null
  }
}

// Storage Provider Classes
class LocalStorageProvider {
  async storeBackup(backup: CloudBackup): Promise<void> {
    const key = `ai-pets-backup-${backup.id}`
    localStorage.setItem(key, JSON.stringify(backup))
  }

  async loadBackups(): Promise<CloudBackup[]> {
    const backups: CloudBackup[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith('ai-pets-backup-')) {
        const backup = JSON.parse(localStorage.getItem(key)!)
        backups.push(backup)
      }
    }
    return backups
  }

  async deleteBackup(backupId: string): Promise<void> {
    const key = `ai-pets-backup-${backupId}`
    localStorage.removeItem(key)
  }
}

class IndexedDBProvider {
  private dbName = 'ai-pets-storage'
  private version = 1

  async storeBackup(backup: CloudBackup): Promise<void> {
    // Simplified IndexedDB implementation
    return Promise.resolve()
  }

  async loadBackups(): Promise<CloudBackup[]> {
    // Simplified IndexedDB implementation
    return Promise.resolve([])
  }

  async deleteBackup(backupId: string): Promise<void> {
    // Simplified IndexedDB implementation
    return Promise.resolve()
  }
}

class CloudProvider {
  async storeBackup(backup: CloudBackup): Promise<void> {
    // Simulate cloud storage
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, Math.random() * 1000 + 500)
    })
  }

  async loadBackups(): Promise<CloudBackup[]> {
    // Simulate cloud storage
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([])
      }, Math.random() * 1000 + 500)
    })
  }

  async deleteBackup(backupId: string): Promise<void> {
    // Simulate cloud storage
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, Math.random() * 500 + 250)
    })
  }

  async syncBackups(): Promise<void> {
    // Simulate cloud sync
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, Math.random() * 2000 + 1000)
    })
  }

  async checkForUpdates(): Promise<CloudBackup[]> {
    // Simulate cloud updates
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([])
      }, Math.random() * 1000 + 500)
    })
  }
}
