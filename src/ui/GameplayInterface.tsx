'use client'

import React, { useState, useEffect } from 'react'
import { Badge, Button, ProgressiveDisclosure } from './components'
import './GameplayInterface.css'

export interface ActiveQuest {
  id: string
  title: string
  objectives: QuestObjective[]
  timeLimit?: number
  progress: number
}

export interface QuestObjective {
  id: string
  description: string
  completed: boolean
  progress: number
  target: number
}

export interface PlayerState {
  health: number
  maxHealth: number
  energy: number
  maxEnergy: number
  position: { x: number; y: number }
}

export interface PetState {
  name: string
  health: number
  maxHealth: number
  mood: 'happy' | 'neutral' | 'tired' | 'excited'
  currentAction: string
}

export interface GameplayInterfaceProps {
  activeQuest?: ActiveQuest
  playerState?: PlayerState
  petState?: PetState
  isPaused?: boolean
  onPause?: () => void
  onResume?: () => void
  onQuit?: () => void
  showMinimap?: boolean
}

export const GameplayInterface: React.FC<GameplayInterfaceProps> = ({
  activeQuest,
  playerState = {
    health: 100,
    maxHealth: 100,
    energy: 80,
    maxEnergy: 100,
    position: { x: 0, y: 0 }
  },
  petState = {
    name: 'Sparky',
    health: 100,
    maxHealth: 100,
    mood: 'happy',
    currentAction: 'idle'
  },
  isPaused = false,
  onPause,
  onResume,
  onQuit,
  showMinimap = true
}) => {
  const [showObjectives, setShowObjectives] = useState(true)
  const [showStats, setShowStats] = useState(false)
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null)

  useEffect(() => {
    if (activeQuest?.timeLimit) {
      setTimeRemaining(activeQuest.timeLimit)
      
      const timer = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev === null || prev <= 0) return 0
          return prev - 1
        })
      }, 1000)
      
      return () => clearInterval(timer)
    }
  }, [activeQuest])

  const formatTime = (seconds: number | null) => {
    if (seconds === null) return ''
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getHealthColor = (percentage: number) => {
    if (percentage > 70) return '#10b981'
    if (percentage > 30) return '#f59e0b'
    return '#ef4444'
  }

  const healthPercentage = (playerState.health / playerState.maxHealth) * 100
  const energyPercentage = (playerState.energy / playerState.maxEnergy) * 100
  const petHealthPercentage = (petState.health / petState.maxHealth) * 100

  return (
    <div className="gameplay-interface">
      {/* Top HUD - Minimal */}
      <div className="hud-top">
        {/* Left: Player Stats (Compact) */}
        <div className="hud-left">
          <button 
            className="stats-toggle"
            onClick={() => setShowStats(!showStats)}
          >
            <div className="stat-bar">
              <span className="stat-label">❤️</span>
              <div className="stat-progress">
                <div 
                  className="stat-fill"
                  style={{ 
                    width: `${healthPercentage}%`,
                    background: getHealthColor(healthPercentage)
                  }}
                />
              </div>
              <span className="stat-value">{playerState.health}</span>
            </div>
            <div className="stat-bar">
              <span className="stat-label">⚡</span>
              <div className="stat-progress">
                <div 
                  className="stat-fill stat-fill--energy"
                  style={{ width: `${energyPercentage}%` }}
                />
              </div>
              <span className="stat-value">{playerState.energy}</span>
            </div>
          </button>

          {/* Expanded Stats */}
          {showStats && (
            <div className="stats-panel">
              <div className="stats-panel__header">Player Stats</div>
              <div className="stats-panel__content">
                <div className="stat-detail">
                  <span>Health:</span>
                  <span>{playerState.health} / {playerState.maxHealth}</span>
                </div>
                <div className="stat-detail">
                  <span>Energy:</span>
                  <span>{playerState.energy} / {playerState.maxEnergy}</span>
                </div>
                <div className="stat-detail">
                  <span>Position:</span>
                  <span>({playerState.position.x}, {playerState.position.y})</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center: Quest Title & Timer */}
        {activeQuest && (
          <div className="hud-center">
            <div className="quest-name">{activeQuest.title}</div>
            {timeRemaining !== null && timeRemaining > 0 && (
              <div className={`quest-timer ${timeRemaining < 60 ? 'urgent' : ''}`}>
                ⏱️ {formatTime(timeRemaining)}
              </div>
            )}
          </div>
        )}

        {/* Right: Menu Button */}
        <div className="hud-right">
          <button 
            className="menu-btn"
            onClick={isPaused ? onResume : onPause}
          >
            {isPaused ? '▶️' : '⏸️'}
          </button>
        </div>
      </div>

      {/* Right Side: Objectives (Collapsible) */}
      {activeQuest && (
        <div className={`objectives-panel ${showObjectives ? 'visible' : 'hidden'}`}>
          <button 
            className="objectives-toggle"
            onClick={() => setShowObjectives(!showObjectives)}
          >
            {showObjectives ? '→' : '←'}
          </button>

          {showObjectives && (
            <div className="objectives-content">
              <div className="objectives-header">
                <h3>🎯 Objectives</h3>
                <Badge variant="primary" size="small">
                  {activeQuest.objectives.filter(o => o.completed).length} / {activeQuest.objectives.length}
                </Badge>
              </div>

              <div className="objectives-list">
                {activeQuest.objectives.map(obj => (
                  <div 
                    key={obj.id}
                    className={`objective-item ${obj.completed ? 'completed' : ''}`}
                  >
                    <input 
                      type="checkbox" 
                      checked={obj.completed}
                      readOnly
                      className="objective-checkbox"
                    />
                    <div className="objective-content">
                      <span className="objective-text">{obj.description}</span>
                      {!obj.completed && obj.target > 0 && (
                        <div className="objective-progress">
                          <div className="mini-progress-bar">
                            <div 
                              className="mini-progress-fill"
                              style={{ width: `${(obj.progress / obj.target) * 100}%` }}
                            />
                          </div>
                          <span className="objective-count">{obj.progress} / {obj.target}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Progress */}
              <div className="quest-overall-progress">
                <div className="progress-label">Quest Progress</div>
                <div className="progress-bar-large">
                  <div 
                    className="progress-fill-large"
                    style={{ width: `${activeQuest.progress}%` }}
                  />
                </div>
                <div className="progress-percentage">{activeQuest.progress}%</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom: Pet Companion (Minimal) */}
      <div className="hud-bottom">
        <div className="pet-companion">
          <div className="pet-avatar">
            <span className="pet-icon">🐾</span>
            <div className="pet-mood-indicator" data-mood={petState.mood} />
          </div>
          <div className="pet-info">
            <span className="pet-name">{petState.name}</span>
            <div className="pet-health-bar">
              <div 
                className="pet-health-fill"
                style={{ 
                  width: `${petHealthPercentage}%`,
                  background: getHealthColor(petHealthPercentage)
                }}
              />
            </div>
            <span className="pet-action">{petState.currentAction}</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions-bar">
          <button className="quick-action" title="Use Item">
            🎒
          </button>
          <button className="quick-action" title="Pet Ability">
            ⭐
          </button>
          <button className="quick-action" title="Map">
            🗺️
          </button>
          <button className="quick-action" title="Help">
            ❓
          </button>
        </div>
      </div>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="pause-overlay">
          <div className="pause-menu">
            <h2 className="pause-title">⏸️ Paused</h2>
            <div className="pause-actions">
              <Button variant="primary" fullWidth onClick={onResume}>
                ▶️ Resume
              </Button>
              <Button variant="secondary" fullWidth onClick={() => alert('Save')}>
                💾 Save Progress
              </Button>
              <Button variant="secondary" fullWidth onClick={() => alert('Settings')}>
                ⚙️ Settings
              </Button>
              <Button variant="danger" fullWidth onClick={onQuit}>
                🚪 Quit to Menu
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Minimap (Optional) */}
      {showMinimap && !isPaused && (
        <div className="minimap">
          <div className="minimap-content">
            <div className="player-marker" />
          </div>
          <span className="minimap-label">Map</span>
        </div>
      )}
    </div>
  )
}

