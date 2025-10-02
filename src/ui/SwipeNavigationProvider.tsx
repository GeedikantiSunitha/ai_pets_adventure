'use client'

import React, { useEffect, useState, useRef, ReactNode } from 'react'
import { navigationManager, NavigationState, SwipeGesture } from './NavigationManager'
import { useRouter, usePathname } from 'next/navigation'

interface SwipeNavigationProviderProps {
  children: ReactNode
  enableVisualFeedback?: boolean
  enableBottomNav?: boolean
  swipeThreshold?: number
}

export const SwipeNavigationProvider: React.FC<SwipeNavigationProviderProps> = ({
  children,
  enableVisualFeedback = true,
  enableBottomNav = true,
  swipeThreshold = 50
}) => {
  const [navState, setNavState] = useState<NavigationState>(navigationManager.getState())
  const [swipeProgress, setSwipeProgress] = useState<number>(0)
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  const [isAnimating, setIsAnimating] = useState(false)
  const [showHint, setShowHint] = useState(true)
  
  const router = useRouter()
  const pathname = usePathname()
  const containerRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number>(0)
  const touchStartY = useRef<number>(0)

  // Configure navigation manager
  useEffect(() => {
    if (swipeThreshold) {
      navigationManager.setSwipeThreshold(swipeThreshold)
    }
  }, [swipeThreshold])

  // Sync navigation state
  useEffect(() => {
    const unsubscribe = navigationManager.onNavigationChange((state) => {
      setNavState(state)
      if (state.currentRoute !== pathname) {
        router.push(state.currentRoute)
      }
    })

    return unsubscribe
  }, [router, pathname])

  // Update current route when pathname changes
  useEffect(() => {
    if (pathname && pathname !== navState.currentRoute) {
      navigationManager.navigate(pathname, { replaceHistory: true })
    }
  }, [pathname, navState.currentRoute])

  // Hide hint after first interaction
  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  // Touch handlers with visual feedback
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return
    
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
    setSwipeProgress(0)
    setSwipeDirection(null)
    setShowHint(false)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return

    const touch = e.touches[0]
    const deltaX = touch.clientX - touchStartX.current
    const deltaY = touch.clientY - touchStartY.current
    const absX = Math.abs(deltaX)
    const absY = Math.abs(deltaY)

    // Only process horizontal swipes
    if (absX > absY && absX > 10) {
      const direction = deltaX > 0 ? 'right' : 'left'
      
      // Check if navigation is possible in this direction
      const canNavigate = direction === 'right' 
        ? navigationManager.canNavigatePrevious()
        : navigationManager.canNavigateNext()

      if (canNavigate) {
        setSwipeDirection(direction)
        
        // Calculate progress (0-100)
        const progress = Math.min((absX / swipeThreshold) * 100, 100)
        setSwipeProgress(progress)

        // Prevent scroll when swiping
        if (absX > 20) {
          e.preventDefault()
        }
      }
    }
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touch = e.changedTouches[0]
    const deltaX = touch.clientX - touchStartX.current
    const absX = Math.abs(deltaX)

    if (absX > swipeThreshold && swipeDirection) {
      // Trigger navigation
      setIsAnimating(true)
      
      if (swipeDirection === 'right') {
        navigationManager.navigateToPrevious()
      } else {
        navigationManager.navigateToNext()
      }

      setTimeout(() => {
        setIsAnimating(false)
        setSwipeProgress(0)
        setSwipeDirection(null)
      }, 300)
    } else {
      // Reset visual feedback
      setSwipeProgress(0)
      setSwipeDirection(null)
    }
  }

  // Get navigation hints
  const prevRoute = navigationManager.getPreviousRoute()
  const nextRoute = navigationManager.getNextRoute()

  return (
    <div 
      ref={containerRef}
      className="swipe-navigation-container"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{ 
        position: 'relative', 
        width: '100%', 
        height: '100%',
        overflow: 'hidden'
      }}
    >
      {/* Swipe Visual Feedback */}
      {enableVisualFeedback && swipeProgress > 0 && swipeDirection && (
        <>
          {/* Left edge indicator (swipe right to go previous) */}
          {swipeDirection === 'right' && prevRoute && (
            <div 
              className="swipe-indicator swipe-indicator-left"
              style={{
                position: 'fixed',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${swipeProgress}%`,
                maxWidth: '200px',
                background: 'linear-gradient(to right, rgba(76, 175, 80, 0.3), transparent)',
                display: 'flex',
                alignItems: 'center',
                paddingLeft: '20px',
                transition: 'opacity 0.2s',
                zIndex: 1000,
                pointerEvents: 'none'
              }}
            >
              <div style={{ 
                fontSize: '2rem', 
                transform: `translateX(${Math.min(swipeProgress - 50, 0)}px)`,
                opacity: Math.min(swipeProgress / 100, 1)
              }}>
                ← {prevRoute.icon} {prevRoute.name}
              </div>
            </div>
          )}

          {/* Right edge indicator (swipe left to go next) */}
          {swipeDirection === 'left' && nextRoute && (
            <div 
              className="swipe-indicator swipe-indicator-right"
              style={{
                position: 'fixed',
                right: 0,
                top: 0,
                bottom: 0,
                width: `${swipeProgress}%`,
                maxWidth: '200px',
                background: 'linear-gradient(to left, rgba(33, 150, 243, 0.3), transparent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                paddingRight: '20px',
                transition: 'opacity 0.2s',
                zIndex: 1000,
                pointerEvents: 'none'
              }}
            >
              <div style={{ 
                fontSize: '2rem',
                transform: `translateX(${Math.max(50 - swipeProgress, 0)}px)`,
                opacity: Math.min(swipeProgress / 100, 1)
              }}>
                {nextRoute.name} {nextRoute.icon} →
              </div>
            </div>
          )}

          {/* Progress indicator at bottom */}
          <div 
            style={{
              position: 'fixed',
              bottom: enableBottomNav ? '70px' : '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(0,0,0,0.7)',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '20px',
              fontSize: '0.9rem',
              zIndex: 1001,
              pointerEvents: 'none'
            }}
          >
            {swipeProgress >= 100 ? 'Release to navigate' : `Swipe ${Math.round(swipeProgress)}%`}
          </div>
        </>
      )}

      {/* Swipe Hints */}
      {enableVisualFeedback && showHint && !swipeProgress && (
        <div 
          style={{
            position: 'fixed',
            bottom: enableBottomNav ? '90px' : '40px',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(0,0,0,0.6)',
            color: 'white',
            padding: '10px 20px',
            borderRadius: '25px',
            fontSize: '0.85rem',
            zIndex: 999,
            animation: 'fadeInOut 3s ease-in-out infinite',
            pointerEvents: 'none',
            textAlign: 'center'
          }}
        >
          👆 Swipe left or right to navigate
        </div>
      )}

      {/* Main Content */}
      <div 
        className={`swipe-navigation-content ${isAnimating ? 'animating' : ''}`}
        style={{
          transform: swipeDirection 
            ? `translateX(${swipeDirection === 'right' ? swipeProgress * 0.5 : -swipeProgress * 0.5}px)`
            : 'translateX(0)',
          transition: isAnimating ? 'transform 0.3s ease-out' : 'none',
          willChange: 'transform'
        }}
      >
        {children}
      </div>

      {/* Bottom Navigation Bar */}
      {enableBottomNav && (
        <nav 
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            height: '60px',
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(10px)',
            borderTop: '1px solid rgba(0,0,0,0.1)',
            display: 'flex',
            justifyContent: 'space-around',
            alignItems: 'center',
            zIndex: 1002,
            boxShadow: '0 -2px 10px rgba(0,0,0,0.1)'
          }}
        >
          {navigationManager.getRoutes().map((route) => (
            <button
              key={route.path}
              onClick={() => navigationManager.navigate(route.path)}
              style={{
                flex: 1,
                height: '100%',
                border: 'none',
                background: 'transparent',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
                cursor: 'pointer',
                color: navState.currentRoute === route.path ? '#2196F3' : '#666',
                fontWeight: navState.currentRoute === route.path ? 'bold' : 'normal',
                fontSize: '0.75rem',
                transition: 'all 0.2s',
                position: 'relative'
              }}
            >
              <span style={{ fontSize: '1.5rem' }}>{route.icon}</span>
              <span>{route.name}</span>
              {navState.currentRoute === route.path && (
                <div 
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '40px',
                    height: '3px',
                    background: '#2196F3',
                    borderRadius: '0 0 3px 3px'
                  }}
                />
              )}
            </button>
          ))}
        </nav>
      )}

      {/* CSS Animation */}
      <style jsx>{`
        @keyframes fadeInOut {
          0%, 100% { opacity: 0; transform: translateX(-50%) translateY(10px); }
          50% { opacity: 1; transform: translateX(-50%) translateY(0); }
        }

        .swipe-navigation-content.animating {
          opacity: 0.5;
        }
      `}</style>
    </div>
  )
}

