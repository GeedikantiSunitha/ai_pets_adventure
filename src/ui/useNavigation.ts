'use client'

import { useEffect, useState } from 'react'
import { navigationManager, NavigationState, NavigationRoute } from './NavigationManager'

/**
 * Custom hook for accessing navigation functionality
 */
export function useNavigation() {
  const [navState, setNavState] = useState<NavigationState>(navigationManager.getState())
  const [routes, setRoutes] = useState<NavigationRoute[]>(navigationManager.getRoutes())

  useEffect(() => {
    // Subscribe to navigation changes
    const unsubscribe = navigationManager.onNavigationChange((state) => {
      setNavState(state)
    })

    // Update routes if they change
    setRoutes(navigationManager.getRoutes())

    return unsubscribe
  }, [])

  return {
    // State
    currentRoute: navState.currentRoute,
    previousRoute: navState.previousRoute,
    canGoBack: navState.canGoBack,
    canGoForward: navState.canGoForward,
    history: navState.history,
    routes,

    // Actions
    navigate: (path: string) => navigationManager.navigate(path),
    goBack: () => navigationManager.goBack(),
    navigateToNext: () => navigationManager.navigateToNext(),
    navigateToPrevious: () => navigationManager.navigateToPrevious(),

    // Utility
    canNavigateNext: () => navigationManager.canNavigateNext(),
    canNavigatePrevious: () => navigationManager.canNavigatePrevious(),
    getNextRoute: () => navigationManager.getNextRoute(),
    getPreviousRoute: () => navigationManager.getPreviousRoute(),
    getCurrentRoute: () => navigationManager.getCurrentRoute(),
    
    // Debug
    debug: () => navigationManager.debug()
  }
}

