'use client'

import React, { useState, useRef, useEffect, ReactNode } from 'react'
import './PullToRefresh.css'

export interface PullToRefreshProps {
  onRefresh: () => Promise<void>
  children: ReactNode
  disabled?: boolean
  threshold?: number
  maxPullDistance?: number
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  children,
  disabled = false,
  threshold = 80,
  maxPullDistance = 150
}) => {
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [canRefresh, setCanRefresh] = useState(false)
  
  const startY = useRef<number>(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const isPulling = useRef<boolean>(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container || disabled) return

    const handleTouchStart = (e: TouchEvent) => {
      // Only trigger if scrolled to top
      if (container.scrollTop === 0 && !isRefreshing) {
        startY.current = e.touches[0].clientY
        isPulling.current = true
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling.current || isRefreshing) return

      const currentY = e.touches[0].clientY
      const distance = currentY - startY.current

      // Only allow pulling down
      if (distance > 0) {
        // Prevent default scroll behavior
        if (distance > 10) {
          e.preventDefault()
        }

        // Apply resistance (slower pull as distance increases)
        const resistanceFactor = Math.min(distance / maxPullDistance, 1)
        const adjustedDistance = Math.min(
          distance * (1 - resistanceFactor * 0.5),
          maxPullDistance
        )

        setPullDistance(adjustedDistance)
        setCanRefresh(adjustedDistance >= threshold)
      }
    }

    const handleTouchEnd = async () => {
      if (!isPulling.current) return

      isPulling.current = false

      if (canRefresh && !isRefreshing) {
        setIsRefreshing(true)
        setPullDistance(threshold) // Lock at threshold during refresh

        try {
          await onRefresh()
        } catch (error) {
          console.error('Refresh failed:', error)
        } finally {
          setIsRefreshing(false)
          setPullDistance(0)
          setCanRefresh(false)
        }
      } else {
        // Reset pull
        setPullDistance(0)
        setCanRefresh(false)
      }
    }

    container.addEventListener('touchstart', handleTouchStart, { passive: true })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd)

    return () => {
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
    }
  }, [disabled, isRefreshing, canRefresh, threshold, maxPullDistance, onRefresh])

  const getRefreshText = () => {
    if (isRefreshing) return 'Refreshing...'
    if (canRefresh) return 'Release to refresh'
    return 'Pull down to refresh'
  }

  const getRotation = () => {
    return Math.min((pullDistance / threshold) * 180, 180)
  }

  return (
    <div 
      ref={containerRef}
      className="pull-to-refresh-container"
    >
      {/* Pull indicator */}
      <div 
        className={`pull-to-refresh-indicator ${isRefreshing ? 'refreshing' : ''} ${canRefresh ? 'can-refresh' : ''}`}
        style={{
          transform: `translateY(${Math.min(pullDistance - threshold, 0)}px)`,
          opacity: pullDistance > 0 ? Math.min(pullDistance / threshold, 1) : 0
        }}
      >
        <div 
          className="pull-icon"
          style={{
            transform: `rotate(${getRotation()}deg)`
          }}
        >
          {isRefreshing ? (
            <svg className="spinner" viewBox="0 0 24 24">
              <circle className="spinner-circle" cx="12" cy="12" r="10" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M19 12l-7 7-7-7" />
            </svg>
          )}
        </div>
        <span className="pull-text">{getRefreshText()}</span>
      </div>

      {/* Content */}
      <div 
        className="pull-to-refresh-content"
        style={{
          transform: `translateY(${pullDistance > 0 ? pullDistance : 0}px)`,
          transition: isPulling.current ? 'none' : 'transform 0.3s ease-out'
        }}
      >
        {children}
      </div>
    </div>
  )
}

