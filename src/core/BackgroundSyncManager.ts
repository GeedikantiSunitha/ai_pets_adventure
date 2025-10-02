import { EventManager } from './EventManager'
import { OfflineQueueManager } from './OfflineQueueManager'

export interface BackgroundSyncConfig {
  enableServiceWorker: boolean
  syncInterval: number
  maxRetries: number
  retryDelay: number
  enableLogging: boolean
  syncOnVisibilityChange: boolean
  syncOnFocus: boolean
  syncOnOnline: boolean
  backgroundSyncTimeout: number
  enablePeriodicSync: boolean
  periodicSyncInterval: number
}

export interface BackgroundSyncTask {
  id: string
  type: 'offline-queue' | 'game-state' | 'player-data' | 'chat-history' | 'achievements'
  priority: 'critical' | 'high' | 'normal' | 'low'
  data: any
  timestamp: number
  retryCount: number
  maxRetries: number
  expiresAt: number
  status: 'pending' | 'running' | 'completed' | 'failed' | 'expired'
}

export interface BackgroundSyncStats {
  totalTasks: number
  tasksCompleted: number
  tasksFailed: number
  tasksExpired: number
  lastSyncTime: number
  backgroundSyncCount: number
  serviceWorkerSupported: boolean
  isServiceWorkerActive: boolean
  connectionRestoreCount: number
  visibilityChangeSyncCount: number
}

export interface ConnectionState {
  isOnline: boolean
  isVisible: boolean
  isFocused: boolean
  lastConnectionTime: number
  lastDisconnectionTime: number
  connectionDuration: number
  disconnectionDuration: number
}

export class BackgroundSyncManager {
  private static instance: BackgroundSyncManager
  private eventManager: EventManager
  private offlineQueueManager: OfflineQueueManager
  private config: BackgroundSyncConfig
  private syncTasks: BackgroundSyncTask[] = []
  private stats: BackgroundSyncStats
  private connectionState: ConnectionState
  private syncTimer: NodeJS.Timeout | null = null
  private periodicSyncTimer: NodeJS.Timeout | null = null
  private serviceWorker: ServiceWorker | null = null
  private taskIdCounter: number = 0

  constructor(eventManager: EventManager, offlineQueueManager: OfflineQueueManager) {
    this.eventManager = eventManager
    this.offlineQueueManager = offlineQueueManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.connectionState = this.getDefaultConnectionState()
    
    this.initializeBackgroundSync()
  }

  public static getInstance(eventManager?: EventManager, offlineQueueManager?: OfflineQueueManager): BackgroundSyncManager {
    if (!BackgroundSyncManager.instance) {
      if (!eventManager || !offlineQueueManager) {
        throw new Error('EventManager and OfflineQueueManager required for first BackgroundSyncManager instantiation')
      }
      BackgroundSyncManager.instance = new BackgroundSyncManager(eventManager, offlineQueueManager)
    }
    return BackgroundSyncManager.instance
  }

  private getDefaultConfig(): BackgroundSyncConfig {
    return {
      enableServiceWorker: true,
      syncInterval: 10000, // 10 seconds
      maxRetries: 3,
      retryDelay: 2000,
      enableLogging: true,
      syncOnVisibilityChange: true,
      syncOnFocus: true,
      syncOnOnline: true,
      backgroundSyncTimeout: 30000, // 30 seconds
      enablePeriodicSync: true,
      periodicSyncInterval: 60000 // 1 minute
    }
  }

  private getDefaultStats(): BackgroundSyncStats {
    return {
      totalTasks: 0,
      tasksCompleted: 0,
      tasksFailed: 0,
      tasksExpired: 0,
      lastSyncTime: 0,
      backgroundSyncCount: 0,
      serviceWorkerSupported: 'serviceWorker' in navigator,
      isServiceWorkerActive: false,
      connectionRestoreCount: 0,
      visibilityChangeSyncCount: 0
    }
  }

  private getDefaultConnectionState(): ConnectionState {
    return {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      isVisible: typeof document !== 'undefined' ? !document.hidden : true,
      isFocused: typeof document !== 'undefined' ? document.hasFocus() : true,
      lastConnectionTime: Date.now(),
      lastDisconnectionTime: 0,
      connectionDuration: 0,
      disconnectionDuration: 0
    }
  }

  private async initializeBackgroundSync(): Promise<void> {
    try {
      await this.setupServiceWorker()
      this.setupEventListeners()
      this.startPeriodicSync()
      
      this.log('Background Sync Manager initialized', 'info')
      
      this.eventManager.emit('background-sync:initialized', {
        serviceWorkerSupported: this.stats.serviceWorkerSupported,
        isServiceWorkerActive: this.stats.isServiceWorkerActive,
        timestamp: Date.now()
      })

    } catch (error) {
      this.log(`Background Sync Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('background-sync:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private async setupServiceWorker(): Promise<void> {
    if (!this.config.enableServiceWorker || !this.stats.serviceWorkerSupported) {
      this.log('Service Worker not supported or disabled', 'warn')
      return
    }

    try {
      // Register service worker for background sync
      const registration = await navigator.serviceWorker.register('/sw.js')
      
      if (registration.active) {
        this.serviceWorker = registration.active
        this.stats.isServiceWorkerActive = true
        
        // Listen for service worker messages
        navigator.serviceWorker.addEventListener('message', (event) => {
          this.handleServiceWorkerMessage(event.data)
        })
        
        this.log('Service Worker registered successfully', 'info')
      } else {
        this.log('Service Worker registration pending', 'warn')
      }
    } catch (error) {
      this.log(`Service Worker registration failed: ${error}`, 'error')
      this.stats.isServiceWorkerActive = false
    }
  }

  private setupEventListeners(): void {
    // Connection state events
    window.addEventListener('online', () => {
      this.handleConnectionRestore()
    })

    window.addEventListener('offline', () => {
      this.handleConnectionLoss()
    })

    // Visibility and focus events
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange()
    })

    window.addEventListener('focus', () => {
      this.handleFocus()
    })

    window.addEventListener('blur', () => {
      this.handleBlur()
    })

    // Page lifecycle events
    window.addEventListener('beforeunload', () => {
      this.handlePageUnload()
    })

    // Offline queue events
    this.eventManager.on('offline-queue:online', (data) => {
      this.handleOfflineQueueOnline(data)
    })

    this.eventManager.on('offline-queue:sync:completed', (data) => {
      this.handleOfflineQueueSyncCompleted(data)
    })
  }

  private handleConnectionRestore(): void {
    this.connectionState.isOnline = true
    this.connectionState.lastConnectionTime = Date.now()
    this.connectionState.disconnectionDuration = this.connectionState.lastConnectionTime - this.connectionState.lastDisconnectionTime
    this.stats.connectionRestoreCount++

    this.log('Connection restored, triggering background sync', 'info')
    
    this.eventManager.emit('background-sync:connection-restored', {
      disconnectionDuration: this.connectionState.disconnectionDuration,
      timestamp: Date.now()
    })

    // Trigger immediate sync
    this.triggerBackgroundSync('connection-restore')
  }

  private handleConnectionLoss(): void {
    this.connectionState.isOnline = false
    this.connectionState.lastDisconnectionTime = Date.now()
    this.connectionState.connectionDuration = this.connectionState.lastDisconnectionTime - this.connectionState.lastConnectionTime

    this.log('Connection lost', 'warn')
    
    this.eventManager.emit('background-sync:connection-lost', {
      connectionDuration: this.connectionState.connectionDuration,
      timestamp: Date.now()
    })
  }

  private handleVisibilityChange(): void {
    const wasVisible = this.connectionState.isVisible
    this.connectionState.isVisible = !document.hidden

    if (wasVisible && !this.connectionState.isVisible) {
      // Page became hidden
      this.log('Page became hidden', 'info')
    } else if (!wasVisible && this.connectionState.isVisible) {
      // Page became visible
      this.log('Page became visible, checking for sync needs', 'info')
      
      if (this.config.syncOnVisibilityChange) {
        this.stats.visibilityChangeSyncCount++
        this.triggerBackgroundSync('visibility-change')
      }
    }
  }

  private handleFocus(): void {
    this.connectionState.isFocused = true
    
    if (this.config.syncOnFocus) {
      this.log('Window focused, triggering background sync', 'info')
      this.triggerBackgroundSync('focus')
    }
  }

  private handleBlur(): void {
    this.connectionState.isFocused = false
    this.log('Window blurred', 'info')
  }

  private handlePageUnload(): void {
    this.log('Page unloading, scheduling background sync', 'info')
    this.scheduleBackgroundSync('page-unload')
  }

  private handleOfflineQueueOnline(data: any): void {
    this.log(`Offline queue came online with ${data.queuedActions} actions`, 'info')
    this.triggerBackgroundSync('offline-queue-online')
  }

  private handleOfflineQueueSyncCompleted(data: any): void {
    this.log(`Offline queue sync completed: ${data.result.syncedCount} synced`, 'info')
    
    if (data.result.syncedCount > 0) {
      this.stats.backgroundSyncCount++
      this.stats.lastSyncTime = Date.now()
    }
  }

  private handleServiceWorkerMessage(data: any): void {
    switch (data.type) {
      case 'background-sync-completed':
        this.handleServiceWorkerSyncCompleted(data)
        break
      case 'background-sync-failed':
        this.handleServiceWorkerSyncFailed(data)
        break
      default:
        this.log(`Unknown service worker message: ${data.type}`, 'warn')
    }
  }

  private handleServiceWorkerSyncCompleted(data: any): void {
    this.log(`Service Worker sync completed: ${data.taskId}`, 'info')
    this.completeSyncTask(data.taskId)
  }

  private handleServiceWorkerSyncFailed(data: any): void {
    this.log(`Service Worker sync failed: ${data.taskId} - ${data.error}`, 'error')
    this.failSyncTask(data.taskId, data.error)
  }

  public async triggerBackgroundSync(trigger: string): Promise<void> {
    try {
      this.log(`Triggering background sync: ${trigger}`, 'info')
      
      // Create sync tasks based on current state
      const tasks = await this.createSyncTasks(trigger)
      
      // Execute sync tasks
      for (const task of tasks) {
        await this.executeSyncTask(task)
      }
      
      this.stats.backgroundSyncCount++
      this.stats.lastSyncTime = Date.now()
      
      this.eventManager.emit('background-sync:triggered', {
        trigger,
        tasksCreated: tasks.length,
        timestamp: Date.now()
      })
      
    } catch (error) {
      this.log(`Background sync failed: ${error}`, 'error')
      this.eventManager.emit('background-sync:error', {
        error: error,
        trigger,
        timestamp: Date.now()
      })
    }
  }

  private async createSyncTasks(trigger: string): Promise<BackgroundSyncTask[]> {
    const tasks: BackgroundSyncTask[] = []
    
    // Always sync offline queue if it has actions
    if (this.offlineQueueManager.getQueueStats().queueSize > 0) {
      tasks.push(this.createSyncTask('offline-queue', 'high', {
        queueStats: this.offlineQueueManager.getQueueStats(),
        trigger
      }))
    }
    
    // Sync game state if connection was restored
    if (trigger === 'connection-restore') {
      tasks.push(this.createSyncTask('game-state', 'critical', {
        connectionRestoreCount: this.stats.connectionRestoreCount,
        trigger
      }))
    }
    
    // Sync player data if page became visible
    if (trigger === 'visibility-change') {
      tasks.push(this.createSyncTask('player-data', 'normal', {
        visibilityChangeCount: this.stats.visibilityChangeSyncCount,
        trigger
      }))
    }
    
    return tasks
  }

  private createSyncTask(type: string, priority: 'critical' | 'high' | 'normal' | 'low', data: any): BackgroundSyncTask {
    const task: BackgroundSyncTask = {
      id: this.generateTaskId(),
      type: type as any,
      priority,
      data,
      timestamp: Date.now(),
      retryCount: 0,
      maxRetries: this.config.maxRetries,
      expiresAt: Date.now() + this.config.backgroundSyncTimeout,
      status: 'pending'
    }
    
    this.syncTasks.push(task)
    this.stats.totalTasks++
    
    return task
  }

  private async executeSyncTask(task: BackgroundSyncTask): Promise<void> {
    try {
      task.status = 'running'
      
      this.log(`Executing sync task: ${task.type} (${task.id})`, 'info')
      
      // Use service worker if available, otherwise execute directly
      if (this.serviceWorker && this.stats.isServiceWorkerActive) {
        await this.executeViaServiceWorker(task)
      } else {
        await this.executeDirectly(task)
      }
      
    } catch (error) {
      this.log(`Sync task execution failed: ${task.id} - ${error}`, 'error')
      await this.handleSyncTaskError(task, error)
    }
  }

  private async executeViaServiceWorker(task: BackgroundSyncTask): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Service Worker sync timeout'))
      }, this.config.backgroundSyncTimeout)
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data.taskId === task.id) {
          clearTimeout(timeout)
          navigator.serviceWorker.removeEventListener('message', handleMessage)
          
          if (event.data.type === 'background-sync-completed') {
            resolve()
          } else {
            reject(new Error(event.data.error))
          }
        }
      }
      
      navigator.serviceWorker.addEventListener('message', handleMessage)
      
      // Send task to service worker
      this.serviceWorker?.postMessage({
        type: 'background-sync',
        task: task
      })
    })
  }

  private async executeDirectly(task: BackgroundSyncTask): Promise<void> {
    switch (task.type) {
      case 'offline-queue':
        await this.syncOfflineQueue(task)
        break
      case 'game-state':
        await this.syncGameState(task)
        break
      case 'player-data':
        await this.syncPlayerData(task)
        break
      case 'chat-history':
        await this.syncChatHistory(task)
        break
      case 'achievements':
        await this.syncAchievements(task)
        break
      default:
        throw new Error(`Unknown sync task type: ${task.type}`)
    }
  }

  private async syncOfflineQueue(task: BackgroundSyncTask): Promise<void> {
    this.log(`Syncing offline queue (${task.id})`, 'info')
    
    // Trigger offline queue sync
    const result = await this.offlineQueueManager.syncQueuedActions()
    
    if (!result.success) {
      throw new Error(`Offline queue sync failed: ${result.errors.join(', ')}`)
    }
    
    this.completeSyncTask(task.id)
  }

  private async syncGameState(task: BackgroundSyncTask): Promise<void> {
    this.log(`Syncing game state (${task.id})`, 'info')
    
    // Emit game state sync event
    this.eventManager.emit('background-sync:game-state', {
      taskId: task.id,
      data: task.data,
      timestamp: Date.now()
    })
    
    this.completeSyncTask(task.id)
  }

  private async syncPlayerData(task: BackgroundSyncTask): Promise<void> {
    this.log(`Syncing player data (${task.id})`, 'info')
    
    // Emit player data sync event
    this.eventManager.emit('background-sync:player-data', {
      taskId: task.id,
      data: task.data,
      timestamp: Date.now()
    })
    
    this.completeSyncTask(task.id)
  }

  private async syncChatHistory(task: BackgroundSyncTask): Promise<void> {
    this.log(`Syncing chat history (${task.id})`, 'info')
    
    // Emit chat history sync event
    this.eventManager.emit('background-sync:chat-history', {
      taskId: task.id,
      data: task.data,
      timestamp: Date.now()
    })
    
    this.completeSyncTask(task.id)
  }

  private async syncAchievements(task: BackgroundSyncTask): Promise<void> {
    this.log(`Syncing achievements (${task.id})`, 'info')
    
    // Emit achievements sync event
    this.eventManager.emit('background-sync:achievements', {
      taskId: task.id,
      data: task.data,
      timestamp: Date.now()
    })
    
    this.completeSyncTask(task.id)
  }

  private completeSyncTask(taskId: string): void {
    const task = this.syncTasks.find(t => t.id === taskId)
    if (task) {
      task.status = 'completed'
      this.stats.tasksCompleted++
      this.log(`Sync task completed: ${taskId}`, 'info')
    }
  }

  private async handleSyncTaskError(task: BackgroundSyncTask, error: any): Promise<void> {
    task.retryCount++
    
    if (task.retryCount >= task.maxRetries) {
      task.status = 'failed'
      this.stats.tasksFailed++
      this.log(`Sync task failed permanently: ${task.id}`, 'error')
    } else {
      task.status = 'pending'
      this.log(`Sync task will retry: ${task.id} (attempt ${task.retryCount})`, 'warn')
      
      // Schedule retry
      setTimeout(() => {
        this.executeSyncTask(task)
      }, this.config.retryDelay * Math.pow(2, task.retryCount - 1))
    }
  }

  private failSyncTask(taskId: string, error: string): void {
    const task = this.syncTasks.find(t => t.id === taskId)
    if (task) {
      task.status = 'failed'
      this.stats.tasksFailed++
      this.log(`Sync task failed: ${taskId} - ${error}`, 'error')
    }
  }

  private scheduleBackgroundSync(trigger: string): void {
    // Schedule background sync for when connection is restored
    if (this.connectionState.isOnline) {
      this.triggerBackgroundSync(trigger)
    } else {
      // Wait for connection to be restored
      const handleOnline = () => {
        window.removeEventListener('online', handleOnline)
        this.triggerBackgroundSync(trigger)
      }
      window.addEventListener('online', handleOnline)
    }
  }

  private startPeriodicSync(): void {
    if (!this.config.enablePeriodicSync) return
    
    this.periodicSyncTimer = setInterval(() => {
      if (this.connectionState.isOnline) {
        this.triggerBackgroundSync('periodic')
      }
    }, this.config.periodicSyncInterval)
  }

  private stopPeriodicSync(): void {
    if (this.periodicSyncTimer) {
      clearInterval(this.periodicSyncTimer)
      this.periodicSyncTimer = null
    }
  }

  private generateTaskId(): string {
    return `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  public getSyncStats(): BackgroundSyncStats {
    return { ...this.stats }
  }

  public getConnectionState(): ConnectionState {
    return { ...this.connectionState }
  }

  public getSyncTasks(): BackgroundSyncTask[] {
    return [...this.syncTasks]
  }

  public updateConfig(newConfig: Partial<BackgroundSyncConfig>): void {
    this.config = { ...this.config, ...newConfig }
    
    // Restart periodic sync if interval changed
    if (newConfig.periodicSyncInterval) {
      this.stopPeriodicSync()
      this.startPeriodicSync()
    }
    
    this.log('Background sync configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error'): void {
    if (this.config.enableLogging) {
      console[level](`[BackgroundSyncManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopPeriodicSync()
    this.syncTasks = []
    this.stats = this.getDefaultStats()
    this.connectionState = this.getDefaultConnectionState()
    
    this.log('Background Sync Manager destroyed', 'info')
  }
}
