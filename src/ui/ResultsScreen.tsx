'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardBody, Badge, Button, CollapsibleSection } from './components'
import './ResultsScreen.css'

export interface QuestRewards {
  experience: number
  coins: number
  orbs: number
  items: RewardItem[]
  achievements: string[]
  unlocks: string[]
}

export interface RewardItem {
  id: string
  name: string
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
  icon: string
  quantity: number
}

export interface ProgressionUpdate {
  levelUp?: {
    oldLevel: number
    newLevel: number
    newSkillPoints: number
  }
  petBondIncrease?: number
  newAchievements?: string[]
  worldUnlocked?: string
  skillsUnlocked?: string[]
}

export interface ResultsScreenProps {
  questTitle: string
  questType: 'story' | 'daily' | 'weekly' | 'event' | 'side'
  success: boolean
  completionTime: number
  performance: 'perfect' | 'great' | 'good' | 'okay'
  rewards: QuestRewards
  progression?: ProgressionUpdate
  onContinue?: () => void
  onReplay?: () => void
  showDetails?: boolean
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  questTitle,
  questType,
  success,
  completionTime,
  performance,
  rewards,
  progression,
  onContinue,
  onReplay,
  showDetails = true
}) => {
  const [animateRewards, setAnimateRewards] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    // Animate rewards appearing
    setTimeout(() => setAnimateRewards(true), 300)
    
    // Show confetti for level up or legendary items
    if (progression?.levelUp || rewards.items.some(i => i.rarity === 'legendary')) {
      setTimeout(() => setShowConfetti(true), 500)
      setTimeout(() => setShowConfetti(false), 3000)
    }
  }, [progression, rewards])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const getPerformanceColor = () => {
    switch (performance) {
      case 'perfect': return '#8b5cf6'
      case 'great': return '#10b981'
      case 'good': return '#3b82f6'
      case 'okay': return '#f59e0b'
      default: return '#6b7280'
    }
  }

  const getPerformanceStars = () => {
    switch (performance) {
      case 'perfect': return '⭐⭐⭐'
      case 'great': return '⭐⭐⭐'
      case 'good': return '⭐⭐'
      case 'okay': return '⭐'
      default: return ''
    }
  }

  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common': return '#9ca3af'
      case 'uncommon': return '#10b981'
      case 'rare': return '#3b82f6'
      case 'epic': return '#8b5cf6'
      case 'legendary': return '#f59e0b'
      default: return '#6b7280'
    }
  }

  return (
    <div className="results-screen">
      {/* Confetti Effect */}
      {showConfetti && <div className="confetti-container">
        {[...Array(50)].map((_, i) => (
          <div key={i} className="confetti" style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 0.5}s`,
            background: ['#667eea', '#764ba2', '#10b981', '#f59e0b', '#ef4444'][Math.floor(Math.random() * 5)]
          }} />
        ))}
      </div>}

      <div className="results-container">
        {/* Success/Failure Header */}
        <div className={`results-header ${success ? 'success' : 'failure'}`}>
          <div className="results-icon">
            {success ? '🎉' : '💔'}
          </div>
          <h1 className="results-title">
            {success ? 'Quest Complete!' : 'Quest Failed'}
          </h1>
          <p className="results-subtitle">{questTitle}</p>
          
          {success && (
            <div className="performance-rating">
              <span className="performance-label">Performance:</span>
              <span 
                className="performance-badge"
                style={{ background: getPerformanceColor() }}
              >
                {performance.toUpperCase()} {getPerformanceStars()}
              </span>
            </div>
          )}
        </div>

        {/* Quest Summary */}
        <Card variant="glass" className={`summary-card ${animateRewards ? 'animate' : ''}`}>
          <CardBody>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="summary-label">Type</span>
                <Badge variant="primary">{questType}</Badge>
              </div>
              <div className="summary-item">
                <span className="summary-label">Time</span>
                <span className="summary-value">{formatTime(completionTime)}</span>
              </div>
              <div className="summary-item">
                <span className="summary-label">Status</span>
                <Badge variant={success ? 'success' : 'danger'}>
                  {success ? 'Completed' : 'Failed'}
                </Badge>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Rewards Section */}
        {success && (
          <div className={`rewards-section ${animateRewards ? 'animate' : ''}`}>
            <h2 className="section-title">🎁 Rewards Earned</h2>
            
            {/* Primary Rewards */}
            <div className="primary-rewards">
              <div className="reward-card reward-card--xp">
                <div className="reward-icon-large">⭐</div>
                <div className="reward-amount">{rewards.experience}</div>
                <div className="reward-label">Experience</div>
              </div>
              
              <div className="reward-card reward-card--coins">
                <div className="reward-icon-large">💰</div>
                <div className="reward-amount">{rewards.coins}</div>
                <div className="reward-label">Coins</div>
              </div>
              
              {rewards.orbs > 0 && (
                <div className="reward-card reward-card--orbs">
                  <div className="reward-icon-large">💎</div>
                  <div className="reward-amount">{rewards.orbs}</div>
                  <div className="reward-label">Orbs</div>
                </div>
              )}
            </div>

            {/* Items - Collapsible */}
            {rewards.items.length > 0 && (
              <CollapsibleSection 
                title="🎁 Items Received" 
                badge={rewards.items.length.toString()}
                defaultOpen={true}
              >
                <div className="items-grid">
                  {rewards.items.map((item, idx) => (
                    <div 
                      key={item.id}
                      className="item-card"
                      style={{ 
                        borderColor: getRarityColor(item.rarity),
                        animationDelay: `${idx * 0.1}s`
                      }}
                    >
                      <div className="item-icon">{item.icon}</div>
                      <div className="item-info">
                        <div className="item-name">{item.name}</div>
                        <div className="item-meta">
                          <Badge 
                            size="small"
                            variant={
                              item.rarity === 'legendary' ? 'warning' :
                              item.rarity === 'epic' ? 'primary' :
                              item.rarity === 'rare' ? 'info' : 'secondary'
                            }
                          >
                            {item.rarity}
                          </Badge>
                          {item.quantity > 1 && (
                            <span className="item-quantity">x{item.quantity}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>
            )}

            {/* Achievements - Collapsible */}
            {rewards.achievements.length > 0 && (
              <CollapsibleSection 
                title="🏆 Achievements Unlocked" 
                badge={rewards.achievements.length.toString()}
                defaultOpen={true}
              >
                <div className="achievements-list">
                  {rewards.achievements.map((achievement, idx) => (
                    <div key={idx} className="achievement-item">
                      <span className="achievement-icon">🏆</span>
                      <span className="achievement-name">{achievement}</span>
                      <Badge variant="success" size="small">New!</Badge>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>
            )}
          </div>
        )}

        {/* Progression Updates */}
        {progression && (
          <div className={`progression-section ${animateRewards ? 'animate' : ''}`}>
            <h2 className="section-title">📈 Progression Updates</h2>
            
            {/* Level Up */}
            {progression.levelUp && (
              <Card variant="elevated" className="level-up-card">
                <CardBody>
                  <div className="level-up-content">
                    <div className="level-up-icon">🎊</div>
                    <div className="level-up-text">
                      <h3>Level Up!</h3>
                      <div className="level-display">
                        <span className="old-level">{progression.levelUp.oldLevel}</span>
                        <span className="level-arrow">→</span>
                        <span className="new-level">{progression.levelUp.newLevel}</span>
                      </div>
                      <p>+{progression.levelUp.newSkillPoints} Skill Points</p>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            {/* Other Updates - Collapsible */}
            <CollapsibleSection title="📊 Additional Updates" defaultOpen={false}>
              <div className="updates-list">
                {progression.petBondIncrease && progression.petBondIncrease > 0 && (
                  <div className="update-item">
                    <span className="update-icon">🐾</span>
                    <span>Pet Bond +{progression.petBondIncrease}%</span>
                  </div>
                )}
                {progression.worldUnlocked && (
                  <div className="update-item update-item--highlight">
                    <span className="update-icon">🌍</span>
                    <span>New World Unlocked: {progression.worldUnlocked}</span>
                    <Badge variant="warning" size="small">New!</Badge>
                  </div>
                )}
                {progression.skillsUnlocked && progression.skillsUnlocked.map((skill, idx) => (
                  <div key={idx} className="update-item">
                    <span className="update-icon">⚡</span>
                    <span>New Skill: {skill}</span>
                  </div>
                ))}
              </div>
            </CollapsibleSection>
          </div>
        )}

        {/* Action Buttons */}
        <div className="results-actions">
          {success && onReplay && (
            <Button variant="secondary" onClick={onReplay}>
              🔄 Replay Quest
            </Button>
          )}
          <Button 
            variant="primary" 
            fullWidth={!onReplay}
            onClick={onContinue}
          >
            {success ? '✨ Continue Adventure' : '🏠 Return to Hub'}
          </Button>
        </div>

        {/* Statistics - Collapsible */}
        {showDetails && (
          <CollapsibleSection title="📊 Detailed Statistics" defaultOpen={false}>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Completion Time:</span>
                <span className="stat-value">{formatTime(completionTime)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Performance Rank:</span>
                <span className="stat-value">{performance}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total XP Earned:</span>
                <span className="stat-value">{rewards.experience}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Coins:</span>
                <span className="stat-value">{rewards.coins}</span>
              </div>
              {rewards.items.length > 0 && (
                <div className="stat-item">
                  <span className="stat-label">Items Found:</span>
                  <span className="stat-value">{rewards.items.length}</span>
                </div>
              )}
              {rewards.achievements.length > 0 && (
                <div className="stat-item">
                  <span className="stat-label">Achievements:</span>
                  <span className="stat-value">{rewards.achievements.length}</span>
                </div>
              )}
            </div>
          </CollapsibleSection>
        )}
      </div>
    </div>
  )
}

