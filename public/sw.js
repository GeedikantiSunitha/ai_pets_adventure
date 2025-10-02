// Service Worker for Background Sync
const CACHE_NAME = 'ai-pets-adventure-sync-v1'
const SYNC_QUEUE_KEY = 'sync-queue'

// Install event
self.addEventListener('install', (event) => {
  console.log('[SW] Service Worker installing')
  self.skipWaiting()
})

// Activate event
self.addEventListener('activate', (event) => {
  console.log('[SW] Service Worker activating')
  event.waitUntil(self.clients.claim())
})

// Background sync event
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync event:', event.tag)
  
  if (event.tag === 'background-sync') {
    event.waitUntil(handleBackgroundSync())
  }
})

// Message event from main thread
self.addEventListener('message', (event) => {
  const { type, task } = event.data
  
  switch (type) {
    case 'background-sync':
      handleSyncTask(task)
      break
    case 'queue-sync':
      queueSyncTask(task)
      break
    default:
      console.log('[SW] Unknown message type:', type)
  }
})

// Handle background sync
async function handleBackgroundSync() {
  try {
    console.log('[SW] Handling background sync')
    
    // Get queued sync tasks
    const syncQueue = await getSyncQueue()
    
    if (syncQueue.length === 0) {
      console.log('[SW] No sync tasks in queue')
      return
    }
    
    // Process each sync task
    for (const task of syncQueue) {
      await processSyncTask(task)
    }
    
    // Clear the queue
    await clearSyncQueue()
    
    console.log('[SW] Background sync completed')
    
  } catch (error) {
    console.error('[SW] Background sync failed:', error)
  }
}

// Handle sync task from main thread
async function handleSyncTask(task) {
  try {
    console.log('[SW] Processing sync task:', task.id)
    
    await processSyncTask(task)
    
    // Notify main thread of completion
    const clients = await self.clients.matchAll()
    clients.forEach(client => {
      client.postMessage({
        type: 'background-sync-completed',
        taskId: task.id,
        timestamp: Date.now()
      })
    })
    
  } catch (error) {
    console.error('[SW] Sync task failed:', error)
    
    // Notify main thread of failure
    const clients = await self.clients.matchAll()
    clients.forEach(client => {
      client.postMessage({
        type: 'background-sync-failed',
        taskId: task.id,
        error: error.message,
        timestamp: Date.now()
      })
    })
  }
}

// Process individual sync task
async function processSyncTask(task) {
  console.log('[SW] Processing task:', task.type, task.id)
  
  switch (task.type) {
    case 'offline-queue':
      await processOfflineQueueSync(task)
      break
    case 'game-state':
      await processGameStateSync(task)
      break
    case 'player-data':
      await processPlayerDataSync(task)
      break
    case 'chat-history':
      await processChatHistorySync(task)
      break
    case 'achievements':
      await processAchievementsSync(task)
      break
    default:
      throw new Error(`Unknown sync task type: ${task.type}`)
  }
}

// Process offline queue sync
async function processOfflineQueueSync(task) {
  console.log('[SW] Syncing offline queue')
  
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  // In a real implementation, this would sync with the server
  console.log('[SW] Offline queue sync completed')
}

// Process game state sync
async function processGameStateSync(task) {
  console.log('[SW] Syncing game state')
  
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 500))
  
  // In a real implementation, this would sync game state with the server
  console.log('[SW] Game state sync completed')
}

// Process player data sync
async function processPlayerDataSync(task) {
  console.log('[SW] Syncing player data')
  
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 300))
  
  // In a real implementation, this would sync player data with the server
  console.log('[SW] Player data sync completed')
}

// Process chat history sync
async function processChatHistorySync(task) {
  console.log('[SW] Syncing chat history')
  
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 800))
  
  // In a real implementation, this would sync chat history with the server
  console.log('[SW] Chat history sync completed')
}

// Process achievements sync
async function processAchievementsSync(task) {
  console.log('[SW] Syncing achievements')
  
  // Simulate network request
  await new Promise(resolve => setTimeout(resolve, 400))
  
  // In a real implementation, this would sync achievements with the server
  console.log('[SW] Achievements sync completed')
}

// Queue sync task for background processing
async function queueSyncTask(task) {
  try {
    const syncQueue = await getSyncQueue()
    syncQueue.push(task)
    await setSyncQueue(syncQueue)
    
    console.log('[SW] Task queued for background sync:', task.id)
    
    // Register background sync
    await self.registration.sync.register('background-sync')
    
  } catch (error) {
    console.error('[SW] Failed to queue sync task:', error)
  }
}

// Get sync queue from IndexedDB
async function getSyncQueue() {
  try {
    const db = await openDB()
    const transaction = db.transaction([SYNC_QUEUE_KEY], 'readonly')
    const store = transaction.objectStore(SYNC_QUEUE_KEY)
    const result = await store.get('queue')
    return result || []
  } catch (error) {
    console.error('[SW] Failed to get sync queue:', error)
    return []
  }
}

// Set sync queue in IndexedDB
async function setSyncQueue(queue) {
  try {
    const db = await openDB()
    const transaction = db.transaction([SYNC_QUEUE_KEY], 'readwrite')
    const store = transaction.objectStore(SYNC_QUEUE_KEY)
    await store.put(queue, 'queue')
  } catch (error) {
    console.error('[SW] Failed to set sync queue:', error)
  }
}

// Clear sync queue
async function clearSyncQueue() {
  try {
    const db = await openDB()
    const transaction = db.transaction([SYNC_QUEUE_KEY], 'readwrite')
    const store = transaction.objectStore(SYNC_QUEUE_KEY)
    await store.delete('queue')
  } catch (error) {
    console.error('[SW] Failed to clear sync queue:', error)
  }
}

// Open IndexedDB
async function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('BackgroundSyncDB', 1)
    
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result
      
      if (!db.objectStoreNames.contains(SYNC_QUEUE_KEY)) {
        db.createObjectStore(SYNC_QUEUE_KEY)
      }
    }
  })
}

// Push event for push notifications (if needed)
self.addEventListener('push', (event) => {
  console.log('[SW] Push event received')
  
  if (event.data) {
    const data = event.data.json()
    console.log('[SW] Push data:', data)
    
    // Handle push notification
    event.waitUntil(handlePushNotification(data))
  }
})

// Handle push notification
async function handlePushNotification(data) {
  try {
    const options = {
      body: data.body || 'New update available',
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      tag: 'background-sync',
      data: data
    }
    
    await self.registration.showNotification(data.title || 'AI Pets Adventure', options)
    
  } catch (error) {
    console.error('[SW] Failed to show notification:', error)
  }
}

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked')
  
  event.notification.close()
  
  event.waitUntil(
    self.clients.matchAll().then(clients => {
      if (clients.length > 0) {
        // Focus existing client
        clients[0].focus()
      } else {
        // Open new window
        self.clients.openWindow('/')
      }
    })
  )
})

console.log('[SW] Service Worker loaded')
