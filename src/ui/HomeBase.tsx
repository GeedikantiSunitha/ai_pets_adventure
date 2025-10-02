'use client'

import React, { useState, useEffect } from 'react'
import { useNavigation } from './useNavigation'
import { Card, CardHeader, CardBody, Badge } from './components'
import './HomeBase.css'

export interface PlayerStats {
  name: string
  level: number
  experience: number
  nextLevelXP: number
  coins: number
  orbs: number
  petBond: number
}

export interface HomeBaseProps {
  playerStats?: PlayerStats
  activeQuestsCount?: number
  unreadNotifications?: number
  onNavigate?: (destination: string) => void
}

export const HomeBase: React.FC<HomeBaseProps> = ({
  playerStats = {
    name: 'Adventurer',
    level: 1,
    experience: 0,
    nextLevelXP: 100,
    coins: 0,
    orbs: 0,
    petBond: 50
  },
  activeQuestsCount = 0,
  unreadNotifications = 0,
  onNavigate
}) => {
  const navigation = useNavigation()
  const [greeting, setGreeting] = useState('')

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good Morning')
    else if (hour < 18) setGreeting('Good Afternoon')
    else setGreeting('Good Evening')
  }, [])

  const handleNavigate = (destination: string) => {
    if (onNavigate) {
      onNavigate(destination)
    } else {
      navigation.navigate(destination)
    }
  }

  const experiencePercentage = (playerStats.experience / playerStats.nextLevelXP) * 100

  return (
    <div className="home-base">
      {/* Welcome Header */}
      <div className="home-base__header">
        <div className="welcome-section">
          <h1 className="greeting">{greeting}, {playerStats.name}!</h1>
          <p className="subtitle">Ready for your next adventure?</p>
        </div>

        {/* Player Quick Stats */}
        <div className="player-quick-stats">
          <div className="stat-item stat-item--level">
            <div className="stat-icon">⭐</div>
            <div className="stat-content">
              <div className="stat-label">Level</div>
              <div className="stat-value">{playerStats.level}</div>
            </div>
          </div>
          <div className="stat-item stat-item--coins">
            <div className="stat-icon">💰</div>
            <div className="stat-content">
              <div className="stat-label">Coins</div>
              <div className="stat-value">{playerStats.coins}</div>
            </div>
          </div>
          <div className="stat-item stat-item--orbs">
            <div className="stat-icon">💎</div>
            <div className="stat-content">
              <div className="stat-label">Orbs</div>
              <div className="stat-value">{playerStats.orbs}</div>
            </div>
          </div>
        </div>

        {/* Experience Progress */}
        <div className="experience-bar">
          <div className="experience-label">
            <span>Experience</span>
            <span>{playerStats.experience} / {playerStats.nextLevelXP} XP</span>
          </div>
          <div className="experience-progress">
            <div 
              className="experience-fill"
              style={{ width: `${experiencePercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Navigation Hub */}
      <div className="navigation-hub">
        <h2 className="section-title">🗺️ Explore</h2>
        
        <div className="navigation-grid">
          {/* Start Adventure */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/game')}
            className="nav-card nav-card--primary"
          >
            <CardBody>
              <div className="nav-icon">🎮</div>
              <h3 className="nav-title">Start Adventure</h3>
              <p className="nav-description">Begin your quest with your AI pet</p>
              {activeQuestsCount > 0 && (
                <Badge variant="success" pill>
                  {activeQuestsCount} Active
                </Badge>
              )}
            </CardBody>
          </Card>

          {/* Quest Board */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/quests')}
            className="nav-card nav-card--quests"
          >
            <CardBody>
              <div className="nav-icon">📜</div>
              <h3 className="nav-title">Quest Board</h3>
              <p className="nav-description">View and manage your quests</p>
              {activeQuestsCount > 0 && (
                <Badge variant="warning" pill>
                  {activeQuestsCount} Active
                </Badge>
              )}
            </CardBody>
          </Card>

          {/* My Pet */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/pet')}
            className="nav-card nav-card--pet"
          >
            <CardBody>
              <div className="nav-icon">🐾</div>
              <h3 className="nav-title">My Pet</h3>
              <p className="nav-description">Train and bond with your companion</p>
              <div className="pet-bond-bar">
                <div 
                  className="pet-bond-fill"
                  style={{ width: `${playerStats.petBond}%` }}
                />
              </div>
              <span className="bond-text">{playerStats.petBond}% Bond</span>
            </CardBody>
          </Card>

          {/* Social */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/social')}
            className="nav-card nav-card--social"
          >
            <CardBody>
              <div className="nav-icon">👥</div>
              <h3 className="nav-title">Social</h3>
              <p className="nav-description">Connect with other adventurers</p>
              {unreadNotifications > 0 && (
                <Badge variant="danger" pill dot>
                  {unreadNotifications} New
                </Badge>
              )}
            </CardBody>
          </Card>

          {/* Inventory */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/inventory')}
            className="nav-card nav-card--inventory"
          >
            <CardBody>
              <div className="nav-icon">🎒</div>
              <h3 className="nav-title">Inventory</h3>
              <p className="nav-description">Manage your items and equipment</p>
            </CardBody>
          </Card>

          {/* Shop */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/shop')}
            className="nav-card nav-card--shop"
          >
            <CardBody>
              <div className="nav-icon">🏪</div>
              <h3 className="nav-title">Shop</h3>
              <p className="nav-description">Buy items and upgrades</p>
            </CardBody>
          </Card>

          {/* Settings */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/settings')}
            className="nav-card nav-card--settings"
          >
            <CardBody>
              <div className="nav-icon">⚙️</div>
              <h3 className="nav-title">Settings</h3>
              <p className="nav-description">Configure your game preferences</p>
            </CardBody>
          </Card>

          {/* Checkpoints */}
          <Card 
            variant="elevated" 
            hoverable 
            clickable
            onClick={() => handleNavigate('/checkpoints')}
            className="nav-card nav-card--checkpoints"
          >
            <CardBody>
              <div className="nav-icon">💾</div>
              <h3 className="nav-title">Checkpoints</h3>
              <p className="nav-description">Save and manage your progress</p>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h2 className="section-title">⚡ Quick Actions</h2>
        
        <div className="actions-grid">
          <button 
            className="quick-action-btn quick-action-btn--daily"
            onClick={() => handleNavigate('/daily-rewards')}
          >
            <span className="action-icon">🎁</span>
            <span className="action-text">Daily Rewards</span>
            <Badge variant="warning" size="small">Ready</Badge>
          </button>

          <button 
            className="quick-action-btn quick-action-btn--events"
            onClick={() => handleNavigate('/events')}
          >
            <span className="action-icon">🎉</span>
            <span className="action-text">Special Events</span>
            {unreadNotifications > 0 && (
              <Badge variant="danger" size="small" dot>New</Badge>
            )}
          </button>

          <button 
            className="quick-action-btn quick-action-btn--leaderboard"
            onClick={() => handleNavigate('/leaderboard')}
          >
            <span className="action-icon">🏆</span>
            <span className="action-text">Leaderboard</span>
          </button>

          <button 
            className="quick-action-btn quick-action-btn--achievements"
            onClick={() => handleNavigate('/achievements')}
          >
            <span className="action-icon">🌟</span>
            <span className="action-text">Achievements</span>
          </button>
        </div>
      </div>

      {/* Daily Tip */}
      <div className="daily-tip">
        <div className="tip-icon">💡</div>
        <div className="tip-content">
          <h3 className="tip-title">Tip of the Day</h3>
          <p className="tip-text">
            Your pet learns faster when you bond with it regularly. Try completing daily quests together!
          </p>
        </div>
      </div>
    </div>
  )
}

