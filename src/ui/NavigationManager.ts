/**
 * NavigationManager - Centralized navigation system with gesture support
 */

export interface NavigationRoute {
  path: string
  name: string
  icon?: string
  order: number
  gestureEnabled: boolean
}

export interface NavigationState {
  currentRoute: string
  previousRoute: string | null
  history: string[]
  canGoBack: boolean
  canGoForward: boolean
}

export interface SwipeGesture {
  direction: 'left' | 'right' | 'up' | 'down'
  distance: number
  velocity: number
  timestamp: number
}

type NavigationListener = (state: NavigationState) => void
type GestureListener = (gesture: SwipeGesture) => void

export class NavigationManager {
  private static instance: NavigationManager
  private routes: NavigationRoute[] = []
  private state: NavigationState = {
    currentRoute: '/',
    previousRoute: null,
    history: ['/'],
    canGoBack: false,
    canGoForward: false
  }
  
  private navigationListeners: Set<NavigationListener> = new Set()
  private gestureListeners: Set<GestureListener> = new Set()
  
  // Touch tracking for gesture detection
  private touchStartX: number = 0
  private touchStartY: number = 0
  private touchStartTime: number = 0
  private isSwiping: boolean = false
  private swipeThreshold: number = 50
  private swipeTimeout: number = 300

  private constructor() {
    this.initializeRoutes()
  }

  public static getInstance(): NavigationManager {
    if (!NavigationManager.instance) {
      NavigationManager.instance = new NavigationManager()
    }
    return NavigationManager.instance
  }

  private initializeRoutes(): void {
    this.routes = [
      { path: '/', name: 'Home', icon: '🏠', order: 0, gestureEnabled: true },
      { path: '/home', name: 'Hub', icon: '🗺️', order: 1, gestureEnabled: true },
      { path: '/quests', name: 'Quests', icon: '📜', order: 2, gestureEnabled: true },
      { path: '/gameplay', name: 'Play', icon: '🎯', order: 3, gestureEnabled: false }, // No swipe during gameplay
      { path: '/results', name: 'Results', icon: '🏆', order: 4, gestureEnabled: true },
      { path: '/webrtc-demo', name: 'Multiplayer', icon: '🌐', order: 5, gestureEnabled: true },
      { path: '/game', name: 'Game', icon: '🎮', order: 6, gestureEnabled: true },
      { path: '/test-input', name: 'Input Test', icon: '⌨️', order: 7, gestureEnabled: true },
      { path: '/components', name: 'Components', icon: '🎨', order: 8, gestureEnabled: true },
      { path: '/checkpoints', name: 'Saves', icon: '💾', order: 9, gestureEnabled: true }
    ]
  }

  // Route Management
  public getRoutes(): NavigationRoute[] {
    return [...this.routes]
  }

  public getCurrentRoute(): string {
    return this.state.currentRoute
  }

  public getState(): NavigationState {
    return { ...this.state }
  }

  public registerRoute(route: NavigationRoute): void {
    const existingIndex = this.routes.findIndex(r => r.path === route.path)
    if (existingIndex !== -1) {
      this.routes[existingIndex] = route
    } else {
      this.routes.push(route)
      this.routes.sort((a, b) => a.order - b.order)
    }
  }

  // Navigation Actions
  public navigate(path: string, options?: { replaceHistory?: boolean }): void {
    if (this.state.currentRoute === path) return

    const previousRoute = this.state.currentRoute

    if (options?.replaceHistory) {
      this.state.history[this.state.history.length - 1] = path
    } else {
      this.state.history.push(path)
    }

    this.state.previousRoute = previousRoute
    this.state.currentRoute = path
    this.state.canGoBack = this.state.history.length > 1
    this.state.canGoForward = false

    this.notifyNavigationListeners()
    
    // Use Next.js router if available
    if (typeof window !== 'undefined' && window.history) {
      window.history.pushState({ path }, '', path)
    }
  }

  public goBack(): void {
    if (!this.state.canGoBack || this.state.history.length <= 1) return

    this.state.history.pop()
    const previousPath = this.state.history[this.state.history.length - 1]
    
    this.state.previousRoute = this.state.currentRoute
    this.state.currentRoute = previousPath
    this.state.canGoBack = this.state.history.length > 1

    this.notifyNavigationListeners()

    if (typeof window !== 'undefined' && window.history) {
      window.history.back()
    }
  }

  public navigateToNext(): void {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    if (currentIndex === -1 || currentIndex >= this.routes.length - 1) return

    const nextRoute = this.routes[currentIndex + 1]
    if (nextRoute.gestureEnabled) {
      this.navigate(nextRoute.path)
    }
  }

  public navigateToPrevious(): void {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    if (currentIndex <= 0) return

    const prevRoute = this.routes[currentIndex - 1]
    if (prevRoute.gestureEnabled) {
      this.navigate(prevRoute.path)
    }
  }

  // Gesture Detection
  public handleTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) return

    this.touchStartX = event.touches[0].clientX
    this.touchStartY = event.touches[0].clientY
    this.touchStartTime = Date.now()
    this.isSwiping = true
  }

  public handleTouchMove(event: TouchEvent): void {
    if (!this.isSwiping || event.touches.length !== 1) return

    // Optionally prevent default to avoid scroll during swipe
    const touch = event.touches[0]
    const deltaX = Math.abs(touch.clientX - this.touchStartX)
    const deltaY = Math.abs(touch.clientY - this.touchStartY)

    // If horizontal swipe is dominant, prevent vertical scroll
    if (deltaX > deltaY && deltaX > this.swipeThreshold / 2) {
      event.preventDefault()
    }
  }

  public handleTouchEnd(event: TouchEvent): void {
    if (!this.isSwiping) return

    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - this.touchStartX
    const deltaY = touch.clientY - this.touchStartY
    const deltaTime = Date.now() - this.touchStartTime

    this.isSwiping = false

    // Check if it's a valid swipe
    if (deltaTime > this.swipeTimeout) return

    const absX = Math.abs(deltaX)
    const absY = Math.abs(deltaY)

    // Determine swipe direction (horizontal swipes for navigation)
    if (absX > this.swipeThreshold && absX > absY) {
      const direction = deltaX > 0 ? 'right' : 'left'
      const velocity = absX / deltaTime

      const gesture: SwipeGesture = {
        direction,
        distance: absX,
        velocity,
        timestamp: Date.now()
      }

      this.handleSwipeGesture(gesture)
      this.notifyGestureListeners(gesture)
    }
  }

  private handleSwipeGesture(gesture: SwipeGesture): void {
    // Swipe right = go to previous screen
    // Swipe left = go to next screen
    if (gesture.direction === 'right') {
      this.navigateToPrevious()
    } else if (gesture.direction === 'left') {
      this.navigateToNext()
    }
  }

  // Event Listeners
  public onNavigationChange(listener: NavigationListener): () => void {
    this.navigationListeners.add(listener)
    return () => this.navigationListeners.delete(listener)
  }

  public onGesture(listener: GestureListener): () => void {
    this.gestureListeners.add(listener)
    return () => this.gestureListeners.delete(listener)
  }

  private notifyNavigationListeners(): void {
    this.navigationListeners.forEach(listener => {
      try {
        listener(this.getState())
      } catch (error) {
        console.error('Navigation listener error:', error)
      }
    })
  }

  private notifyGestureListeners(gesture: SwipeGesture): void {
    this.gestureListeners.forEach(listener => {
      try {
        listener(gesture)
      } catch (error) {
        console.error('Gesture listener error:', error)
      }
    })
  }

  // Configuration
  public setSwipeThreshold(threshold: number): void {
    this.swipeThreshold = threshold
  }

  public setSwipeTimeout(timeout: number): void {
    this.swipeTimeout = timeout
  }

  // Utility Methods
  public canNavigateNext(): boolean {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    return currentIndex < this.routes.length - 1 && 
           currentIndex !== -1 && 
           this.routes[currentIndex + 1].gestureEnabled
  }

  public canNavigatePrevious(): boolean {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    return currentIndex > 0 && this.routes[currentIndex - 1].gestureEnabled
  }

  public getNextRoute(): NavigationRoute | null {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    if (currentIndex === -1 || currentIndex >= this.routes.length - 1) return null
    return this.routes[currentIndex + 1]
  }

  public getPreviousRoute(): NavigationRoute | null {
    const currentIndex = this.routes.findIndex(r => r.path === this.state.currentRoute)
    if (currentIndex <= 0) return null
    return this.routes[currentIndex - 1]
  }

  // Debug
  public debug(): void {
    console.log('NavigationManager State:', {
      currentRoute: this.state.currentRoute,
      history: this.state.history,
      canGoBack: this.state.canGoBack,
      routes: this.routes
    })
  }
}

export const navigationManager = NavigationManager.getInstance()

