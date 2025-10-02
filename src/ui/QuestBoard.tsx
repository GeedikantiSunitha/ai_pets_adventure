'use client'

import React, { useState, useEffect } from 'react'
import { QuestManager } from '@/worlds/QuestManager'
import { EventManager } from '@/core/EventManager'
import { CollapsibleSection, ShowMore } from './components'
import './QuestBoard.css'

export interface QuestBoardQuest {
  id: string
  title: string
  description: string
  type: 'story' | 'side' | 'daily' | 'weekly' | 'event' | 'challenge'
  difficulty: 'easy' | 'medium' | 'hard' | 'expert'
  status: 'available' | 'active' | 'completed' | 'locked'
  progress: number
  rewards: {
    experience: number
    coins: number
    items: string[]
  }
  timeLimit?: number
  expiresAt?: number
}

export interface QuestBoardProps {
  onQuestSelect?: (quest: QuestBoardQuest) => void
  onRefresh?: () => Promise<void>
  filterType?: 'all' | 'story' | 'daily' | 'weekly' | 'event'
}

export const QuestBoard: React.FC<QuestBoardProps> = ({
  onQuestSelect,
  onRefresh,
  filterType = 'all'
}) => {
  const [quests, setQuests] = useState<QuestBoardQuest[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<string>(filterType)
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  useEffect(() => {
    loadQuests()
    
    // Subscribe to quest events
    const eventManager = EventManager.getInstance()
    const questStartedId = eventManager.on('questStarted', () => loadQuests())
    const questCompletedId = eventManager.on('questCompleted', () => loadQuests())
    
    return () => {
      if (questStartedId) eventManager.off(questStartedId)
      if (questCompletedId) eventManager.off(questCompletedId)
    }
  }, [])

  const loadQuests = async () => {
    setIsLoading(true)
    try {
      // Simulate loading from QuestManager
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // Generate sample quests (in real implementation, fetch from QuestManager)
      const sampleQuests: QuestBoardQuest[] = [
        {
          id: 'daily_1',
          title: '🌅 Morning Puzzle Challenge',
          description: 'Solve 3 puzzles before noon to earn bonus rewards',
          type: 'daily',
          difficulty: 'easy',
          status: 'available',
          progress: 0,
          rewards: { experience: 150, coins: 100, items: ['Energy Potion'] },
          expiresAt: Date.now() + 8 * 60 * 60 * 1000 // 8 hours
        },
        {
          id: 'story_1',
          title: '📜 The Lost Artifact',
          description: 'Search the Mystic Forest for the ancient artifact',
          type: 'story',
          difficulty: 'medium',
          status: 'active',
          progress: 45,
          rewards: { experience: 500, coins: 300, items: ['Ancient Map', 'Magic Compass'] }
        },
        {
          id: 'weekly_1',
          title: '🏆 Weekly Champion',
          description: 'Complete 10 quests this week to earn the champion title',
          type: 'weekly',
          difficulty: 'hard',
          status: 'active',
          progress: 60,
          rewards: { experience: 1000, coins: 750, items: ['Champion Badge', 'Rare Pet Accessory'] },
          expiresAt: Date.now() + 4 * 24 * 60 * 60 * 1000 // 4 days
        },
        {
          id: 'event_1',
          title: '🎃 Halloween Special',
          description: 'Limited time event: Collect spooky items in the Haunted Forest',
          type: 'event',
          difficulty: 'expert',
          status: 'available',
          progress: 0,
          rewards: { experience: 2000, coins: 1500, items: ['Halloween Costume', 'Spooky Pet', 'Rare Candy'] },
          expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
        },
        {
          id: 'side_1',
          title: '🐾 Pet Training Session',
          description: 'Help your pet learn a new trick',
          type: 'side',
          difficulty: 'easy',
          status: 'available',
          progress: 0,
          rewards: { experience: 100, coins: 50, items: ['Training Treat'] }
        }
      ]
      
      setQuests(sampleQuests)
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Failed to load quests:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    await loadQuests()
    if (onRefresh) {
      await onRefresh()
    }
  }

  const filteredQuests = activeFilter === 'all' 
    ? quests 
    : quests.filter(q => q.type === activeFilter)

  const getQuestTypeIcon = (type: string) => {
    switch (type) {
      case 'story': return '📜'
      case 'daily': return '🌅'
      case 'weekly': return '📅'
      case 'event': return '🎉'
      case 'side': return '🐾'
      default: return '⭐'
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

  const getTimeRemaining = (expiresAt?: number) => {
    if (!expiresAt) return null
    
    const remaining = expiresAt - Date.now()
    const hours = Math.floor(remaining / (60 * 60 * 1000))
    const days = Math.floor(hours / 24)
    
    if (days > 0) return `${days}d remaining`
    if (hours > 0) return `${hours}h remaining`
    return 'Expires soon!'
  }

  return (
    <div className="quest-board">
      {/* Header */}
      <div className="quest-board__header">
        <div>
          <h2 className="quest-board__title">Quest Board</h2>
          <p className="quest-board__subtitle">
            {filteredQuests.length} quests available
            {' • '}
            Last updated: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="quest-board__filters">
        {['all', 'story', 'daily', 'weekly', 'event'].map(filter => (
          <button
            key={filter}
            className={`filter-btn ${activeFilter === filter ? 'active' : ''}`}
            onClick={() => setActiveFilter(filter)}
          >
            {filter.charAt(0).toUpperCase() + filter.slice(1)}
          </button>
        ))}
      </div>

      {/* Quest List */}
      {isLoading ? (
        <div className="quest-board__loading">
          <div className="spinner" />
          <p>Loading quests...</p>
        </div>
      ) : filteredQuests.length === 0 ? (
        <div className="quest-board__empty">
          <p>No {activeFilter} quests available</p>
        </div>
      ) : (
        <div className="quest-board__list">
          {filteredQuests.map(quest => (
            <div
              key={quest.id}
              className={`quest-item quest-item--${quest.status}`}
              onClick={() => onQuestSelect?.(quest)}
            >
              {/* Quest Header */}
              <div className="quest-item__header">
                <span className="quest-item__icon">
                  {getQuestTypeIcon(quest.type)}
                </span>
                <div className="quest-item__title-group">
                  <h3 className="quest-item__title">{quest.title}</h3>
                  <div className="quest-item__badges">
                    <span 
                      className="quest-badge quest-badge--difficulty"
                      style={{ background: getDifficultyColor(quest.difficulty) }}
                    >
                      {quest.difficulty}
                    </span>
                    <span 
                      className="quest-badge quest-badge--status"
                      style={{ background: getStatusColor(quest.status) }}
                    >
                      {quest.status}
                    </span>
                    {quest.expiresAt && (
                      <span className="quest-badge quest-badge--time">
                        ⏰ {getTimeRemaining(quest.expiresAt)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Quest Description - Collapsible for long descriptions */}
              <ShowMore maxHeight={60}>
                <p className="quest-item__description">{quest.description}</p>
              </ShowMore>

              {/* Progress Bar */}
              {quest.status === 'active' && (
                <div className="quest-item__progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ width: `${quest.progress}%` }}
                    />
                  </div>
                  <span className="progress-text">{quest.progress}%</span>
                </div>
              )}

              {/* Rewards - Collapsible */}
              <CollapsibleSection 
                title="Rewards" 
                badge={quest.rewards.items.length > 0 ? quest.rewards.items.length.toString() : undefined}
                defaultOpen={false}
              >
                <div className="quest-item__rewards">
                  <div className="reward">⭐ {quest.rewards.experience} XP</div>
                  <div className="reward">💰 {quest.rewards.coins}</div>
                  {quest.rewards.items.length > 0 && (
                    <div className="reward-items">
                      {quest.rewards.items.map((item, idx) => (
                        <div key={idx} className="reward-item-detail">🎁 {item}</div>
                      ))}
                    </div>
                  )}
                </div>
              </CollapsibleSection>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

