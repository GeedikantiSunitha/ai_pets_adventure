'use client'

import React, { useState, useRef, useEffect } from 'react'
import './WorldQuestNavigator.css'

export interface World {
  id: string
  name: string
  description: string
  icon: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  unlocked: boolean
  progress: number
  image?: string
}

export interface Quest {
  id: string
  title: string
  description: string
  worldId: string
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  type: 'story' | 'side' | 'daily' | 'weekly' | 'event'
  status: 'available' | 'active' | 'completed' | 'locked'
  progress: number
  rewards: {
    coins: number
    experience: number
    items: string[]
  }
}

export interface WorldQuestNavigatorProps {
  worlds?: World[]
  quests?: Quest[]
  mode: 'worlds' | 'quests'
  onWorldSelect?: (world: World) => void
  onQuestSelect?: (quest: Quest) => void
  currentWorldId?: string
  currentQuestId?: string
}

export const WorldQuestNavigator: React.FC<WorldQuestNavigatorProps> = ({
  worlds = [],
  quests = [],
  mode,
  onWorldSelect,
  onQuestSelect,
  currentWorldId,
  currentQuestId
}) => {
  const items = mode === 'worlds' ? worlds : quests
  const [currentIndex, setCurrentIndex] = useState(0)
  const [swipeOffset, setSwipeOffset] = useState(0)
  const [isTransitioning, setIsTransitioning] = useState(false)
  
  const touchStartX = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const swipeThreshold = 100

  // Find current index based on selected world/quest
  useEffect(() => {
    if (mode === 'worlds' && currentWorldId) {
      const index = worlds.findIndex(w => w.id === currentWorldId)
      if (index !== -1) setCurrentIndex(index)
    } else if (mode === 'quests' && currentQuestId) {
      const index = quests.findIndex(q => q.id === currentQuestId)
      if (index !== -1) setCurrentIndex(index)
    }
  }, [currentWorldId, currentQuestId, mode, worlds, quests])

  const handleTouchStart = (e: React.TouchEvent) => {
    if (items.length <= 1) return
    touchStartX.current = e.touches[0].clientX
    setIsTransitioning(false)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (items.length <= 1) return
    
    const deltaX = e.touches[0].clientX - touchStartX.current
    setSwipeOffset(deltaX)
  }

  const handleTouchEnd = () => {
    if (items.length <= 1) {
      setSwipeOffset(0)
      return
    }

    const absOffset = Math.abs(swipeOffset)
    
    if (absOffset > swipeThreshold) {
      if (swipeOffset > 0 && currentIndex > 0) {
        // Swiped right - go to previous
        navigateToIndex(currentIndex - 1)
      } else if (swipeOffset < 0 && currentIndex < items.length - 1) {
        // Swiped left - go to next
        navigateToIndex(currentIndex + 1)
      } else {
        resetSwipe()
      }
    } else {
      resetSwipe()
    }
  }

  const navigateToIndex = (index: number) => {
    setIsTransitioning(true)
    setCurrentIndex(index)
    setSwipeOffset(0)

    // Notify parent component
    if (mode === 'worlds' && onWorldSelect) {
      onWorldSelect(worlds[index])
    } else if (mode === 'quests' && onQuestSelect) {
      onQuestSelect(quests[index])
    }

    setTimeout(() => setIsTransitioning(false), 300)
  }

  const resetSwipe = () => {
    setIsTransitioning(true)
    setSwipeOffset(0)
    setTimeout(() => setIsTransitioning(false), 300)
  }

  const handlePrevious = () => {
    if (currentIndex > 0) {
      navigateToIndex(currentIndex - 1)
    }
  }

  const handleNext = () => {
    if (currentIndex < items.length - 1) {
      navigateToIndex(currentIndex + 1)
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '#10b981'
      case 'medium': return '#f59e0b'
      case 'hard': return '#ef4444'
      case 'expert': return '#8b5cf6'
      default: return '#6b7280'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return '#3b82f6'
      case 'active': return '#10b981'
      case 'completed': return '#8b5cf6'
      case 'locked': return '#6b7280'
      default: return '#6b7280'
    }
  }

  if (items.length === 0) {
    return (
      <div className="world-quest-navigator world-quest-navigator--empty">
        <p>No {mode} available</p>
      </div>
    )
  }

  const currentItem = items[currentIndex]

  return (
    <div 
      ref={containerRef}
      className="world-quest-navigator"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Navigation Arrows */}
      {items.length > 1 && (
        <>
          <button
            className="nav-arrow nav-arrow--left"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
            aria-label="Previous"
          >
            ←
          </button>
          
          <button
            className="nav-arrow nav-arrow--right"
            onClick={handleNext}
            disabled={currentIndex === items.length - 1}
            aria-label="Next"
          >
            →
          </button>
        </>
      )}

      {/* Swipe Container */}
      <div 
        className="navigator-track"
        style={{
          transform: `translateX(calc(-${currentIndex * 100}% + ${swipeOffset}px))`,
          transition: isTransitioning ? 'transform 0.3s ease-out' : 'none'
        }}
      >
        {items.map((item, index) => (
          <div key={item.id} className="navigator-item">
            {mode === 'worlds' ? (
              <WorldCard world={item as World} getDifficultyColor={getDifficultyColor} />
            ) : (
              <QuestCard quest={item as Quest} getDifficultyColor={getDifficultyColor} getStatusColor={getStatusColor} />
            )}
          </div>
        ))}
      </div>

      {/* Indicators */}
      {items.length > 1 && (
        <div className="navigator-indicators">
          {items.map((_, index) => (
            <button
              key={index}
              className={`indicator-dot ${index === currentIndex ? 'active' : ''}`}
              onClick={() => navigateToIndex(index)}
              aria-label={`Go to ${mode} ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Swipe Hint */}
      {items.length > 1 && swipeOffset === 0 && !isTransitioning && (
        <div className="swipe-hint">
          👈 Swipe to explore {mode} 👉
        </div>
      )}

      {/* Counter */}
      <div className="navigator-counter">
        {currentIndex + 1} / {items.length}
      </div>
    </div>
  )
}

// World Card Component
const WorldCard: React.FC<{ world: World; getDifficultyColor: (d: string) => string }> = ({ 
  world, 
  getDifficultyColor 
}) => (
  <div className={`world-card ${!world.unlocked ? 'locked' : ''}`}>
    <div className="world-icon">{world.icon}</div>
    <h2 className="world-name">{world.name}</h2>
    <p className="world-description">{world.description}</p>
    
    <div className="world-meta">
      <span 
        className="difficulty-badge"
        style={{ background: getDifficultyColor(world.difficulty) }}
      >
        {world.difficulty}
      </span>
      {world.unlocked && (
        <span className="progress-badge">
          {world.progress}% Complete
        </span>
      )}
      {!world.unlocked && (
        <span className="locked-badge">🔒 Locked</span>
      )}
    </div>

    {world.unlocked && (
      <div className="progress-bar">
        <div 
          className="progress-fill"
          style={{ width: `${world.progress}%` }}
        />
      </div>
    )}
  </div>
)

// Quest Card Component
const QuestCard: React.FC<{ 
  quest: Quest; 
  getDifficultyColor: (d: string) => string;
  getStatusColor: (s: string) => string;
}> = ({ quest, getDifficultyColor, getStatusColor }) => (
  <div className={`quest-card quest-card--${quest.status}`}>
    <div className="quest-header">
      <h2 className="quest-title">{quest.title}</h2>
      <span 
        className="quest-type"
        style={{ background: getStatusColor(quest.status) }}
      >
        {quest.type}
      </span>
    </div>
    
    <p className="quest-description">{quest.description}</p>
    
    <div className="quest-meta">
      <span 
        className="difficulty-badge"
        style={{ background: getDifficultyColor(quest.difficulty) }}
      >
        {quest.difficulty}
      </span>
      <span 
        className="status-badge"
        style={{ background: getStatusColor(quest.status) }}
      >
        {quest.status}
      </span>
    </div>

    {quest.status !== 'locked' && (
      <>
        <div className="progress-bar">
          <div 
            className="progress-fill"
            style={{ width: `${quest.progress}%` }}
          />
        </div>
        <p className="progress-text">{quest.progress}% Complete</p>
      </>
    )}

    <div className="quest-rewards">
      <div className="reward-item">💰 {quest.rewards.coins}</div>
      <div className="reward-item">⭐ {quest.rewards.experience} XP</div>
      {quest.rewards.items.length > 0 && (
        <div className="reward-item">🎁 {quest.rewards.items.length} items</div>
      )}
    </div>
  </div>
)

