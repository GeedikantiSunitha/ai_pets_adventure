'use client'

import React, { useState, useEffect } from 'react'
import { WorldQuestNavigator, World, Quest } from './WorldQuestNavigator'
import { Card, CardHeader, CardBody, Badge, Button, CollapsibleSection } from './components'
import { QuestManager } from '@/worlds/QuestManager'
import './QuestSelection.css'

export interface QuestSelectionProps {
  onQuestStart?: (questId: string) => void
  onWorldSelect?: (worldId: string) => void
}

export const QuestSelection: React.FC<QuestSelectionProps> = ({
  onQuestStart,
  onWorldSelect
}) => {
  const [selectedWorld, setSelectedWorld] = useState<World | null>(null)
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null)
  const [worldQuests, setWorldQuests] = useState<Quest[]>([])
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map')

  // Sample worlds data
  const worlds: World[] = [
    {
      id: 'home',
      name: 'Home Base',
      description: 'Your cozy home base where adventures begin. A safe place to rest and prepare.',
      icon: '🏠',
      difficulty: 'easy',
      unlocked: true,
      progress: 100,
      image: '/assets/worlds/home.jpg'
    },
    {
      id: 'forest',
      name: 'Mystic Forest',
      description: 'Ancient trees hide magical secrets. Dense foliage conceals mysterious creatures and hidden treasures.',
      icon: '🌲',
      difficulty: 'medium',
      unlocked: true,
      progress: 65,
      image: '/assets/worlds/forest.jpg'
    },
    {
      id: 'caves',
      name: 'Crystal Caverns',
      description: 'Deep underground crystal caves full of puzzles. Beautiful but dangerous, with ancient guardians protecting the crystals.',
      icon: '💎',
      difficulty: 'hard',
      unlocked: true,
      progress: 30,
      image: '/assets/worlds/caves.jpg'
    },
    {
      id: 'sky',
      name: 'Sky Islands',
      description: 'Floating islands in the clouds. A mystical realm accessible only to the most skilled adventurers.',
      icon: '☁️',
      difficulty: 'expert',
      unlocked: false,
      progress: 0,
      image: '/assets/worlds/sky.jpg'
    }
  ]

  // All available quests
  const allQuests: Quest[] = [
    // Home World Quests
    {
      id: 'tutorial',
      title: 'Welcome to Adventure',
      description: 'Learn the basics of gameplay, pet interaction, and quest mechanics. Your journey begins here!',
      worldId: 'home',
      difficulty: 'easy',
      type: 'story',
      status: 'completed',
      progress: 100,
      rewards: { coins: 100, experience: 50, items: ['Basic Sword', 'Starter Shield'] }
    },
    {
      id: 'home_training',
      title: 'Pet Training 101',
      description: 'Train with your pet and learn essential combat skills together.',
      worldId: 'home',
      difficulty: 'easy',
      type: 'side',
      status: 'available',
      progress: 0,
      rewards: { coins: 150, experience: 100, items: ['Training Manual'] }
    },
    // Forest Quests
    {
      id: 'forest_quest_1',
      title: 'Lost in the Woods',
      description: 'Find the path through the enchanted forest and discover what lies at its heart.',
      worldId: 'forest',
      difficulty: 'medium',
      type: 'story',
      status: 'active',
      progress: 45,
      rewards: { coins: 250, experience: 150, items: ['Forest Map', 'Magic Compass', 'Enchanted Leaf'] }
    },
    {
      id: 'forest_daily',
      title: 'Forest Guardian',
      description: 'Protect the forest from dark creatures threatening the wildlife.',
      worldId: 'forest',
      difficulty: 'medium',
      type: 'daily',
      status: 'available',
      progress: 0,
      rewards: { coins: 200, experience: 120, items: ['Guardian Token'] }
    },
    // Cave Quests
    {
      id: 'cave_crystals',
      title: 'Crystal Collector',
      description: 'Collect rare crystals from the deepest chambers while avoiding ancient traps.',
      worldId: 'caves',
      difficulty: 'hard',
      type: 'story',
      status: 'available',
      progress: 0,
      rewards: { coins: 500, experience: 300, items: ['Crystal Shard', 'Rare Gem', 'Ancient Pickaxe'] }
    },
    {
      id: 'daily_challenge',
      title: 'Daily Puzzle Master',
      description: 'Complete 5 challenging puzzles in under 10 minutes. Test your wit and reflexes!',
      worldId: 'caves',
      difficulty: 'hard',
      type: 'daily',
      status: 'available',
      progress: 0,
      rewards: { coins: 500, experience: 300, items: ['Puzzle Box', 'Wisdom Crystal'] }
    },
    // Sky Quests
    {
      id: 'sky_unlock',
      title: 'Reach for the Sky',
      description: 'Complete all previous world quests to unlock the mysterious Sky Islands. Legend says untold treasures await.',
      worldId: 'sky',
      difficulty: 'expert',
      type: 'event',
      status: 'locked',
      progress: 0,
      rewards: { coins: 1000, experience: 500, items: ['Wings', 'Cloud Staff', 'Sky Crystal'] }
    }
  ]

  // Update quests when world changes
  useEffect(() => {
    if (selectedWorld) {
      const filtered = allQuests.filter(q => q.worldId === selectedWorld.id)
      setWorldQuests(filtered)
      onWorldSelect?.(selectedWorld.id)
    }
  }, [selectedWorld, onWorldSelect])

  const handleWorldSelect = (world: World) => {
    setSelectedWorld(world)
    setSelectedQuest(null)
  }

  const handleQuestSelect = (quest: Quest) => {
    setSelectedQuest(quest)
  }

  const handleStartQuest = (questId: string) => {
    onQuestStart?.(questId)
    alert(`Starting quest: ${selectedQuest?.title}`)
  }

  return (
    <div className="quest-selection">
      {/* Header */}
      <div className="quest-selection__header">
        <h1 className="quest-selection__title">🗺️ Quest Selection</h1>
        <p className="quest-selection__subtitle">Choose your adventure</p>
        
        {/* View Mode Toggle */}
        <div className="view-toggle">
          <button
            className={`toggle-btn ${viewMode === 'map' ? 'active' : ''}`}
            onClick={() => setViewMode('map')}
          >
            🗺️ World Map
          </button>
          <button
            className={`toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            📋 Quest List
          </button>
        </div>
      </div>

      {/* World Map View */}
      {viewMode === 'map' && (
        <div className="world-map-container">
          <div className="world-map-section">
            <h2 className="section-title">🌍 Select a World</h2>
            <WorldQuestNavigator
              mode="worlds"
              worlds={worlds}
              onWorldSelect={handleWorldSelect}
              currentWorldId={selectedWorld?.id}
            />
          </div>

          {/* World Details */}
          {selectedWorld && (
            <Card variant="glass" className="world-details-card">
              <CardHeader 
                title={`${selectedWorld.icon} ${selectedWorld.name}`}
                action={
                  <Badge 
                    variant={selectedWorld.unlocked ? 'success' : 'secondary'}
                    pill
                  >
                    {selectedWorld.unlocked ? 'Unlocked' : 'Locked'}
                  </Badge>
                }
              />
              <CardBody>
                <p className="world-full-description">{selectedWorld.description}</p>
                
                <div className="world-stats">
                  <div className="stat">
                    <span className="stat-label">Difficulty:</span>
                    <Badge 
                      variant={
                        selectedWorld.difficulty === 'easy' ? 'success' :
                        selectedWorld.difficulty === 'medium' ? 'warning' :
                        selectedWorld.difficulty === 'hard' ? 'danger' : 'primary'
                      }
                    >
                      {selectedWorld.difficulty}
                    </Badge>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Progress:</span>
                    <span className="stat-value">{selectedWorld.progress}%</span>
                  </div>
                  <div className="stat">
                    <span className="stat-label">Quests:</span>
                    <span className="stat-value">
                      {allQuests.filter(q => q.worldId === selectedWorld.id).length}
                    </span>
                  </div>
                </div>

                {selectedWorld.unlocked && (
                  <div className="world-progress-bar">
                    <div 
                      className="world-progress-fill"
                      style={{ width: `${selectedWorld.progress}%` }}
                    />
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {/* Available Quests in Selected World */}
          {selectedWorld && worldQuests.length > 0 && (
            <div className="world-quests-section">
              <h2 className="section-title">
                📜 Quests in {selectedWorld.name}
                <Badge variant="primary" pill>{worldQuests.length}</Badge>
              </h2>
              
              <WorldQuestNavigator
                mode="quests"
                quests={worldQuests}
                onQuestSelect={handleQuestSelect}
                currentQuestId={selectedQuest?.id}
              />
            </div>
          )}
        </div>
      )}

      {/* Quest List View */}
      {viewMode === 'list' && (
        <div className="quest-list-container">
          <h2 className="section-title">📋 All Available Quests</h2>
          
          <div className="quest-list-grid">
            {allQuests.map(quest => (
              <Card
                key={quest.id}
                variant="elevated"
                hoverable
                clickable
                onClick={() => setSelectedQuest(quest)}
                className={`quest-list-item ${selectedQuest?.id === quest.id ? 'selected' : ''} ${quest.status === 'locked' ? 'locked' : ''}`}
              >
                <CardBody>
                  <div className="quest-list-header">
                    <h3 className="quest-list-title">{quest.title}</h3>
                    <div className="quest-list-badges">
                      <Badge variant={
                        quest.status === 'available' ? 'info' :
                        quest.status === 'active' ? 'success' :
                        quest.status === 'completed' ? 'primary' : 'secondary'
                      } size="small">
                        {quest.status}
                      </Badge>
                      <Badge variant="secondary" size="small">
                        {quest.type}
                      </Badge>
                    </div>
                  </div>
                  
                  <p className="quest-list-description">{quest.description}</p>
                  
                  <div className="quest-list-meta">
                    <span>🌍 {worlds.find(w => w.id === quest.worldId)?.name}</span>
                    <span className="difficulty-badge" style={{
                      background: quest.difficulty === 'easy' ? '#10b981' :
                                 quest.difficulty === 'medium' ? '#f59e0b' :
                                 quest.difficulty === 'hard' ? '#ef4444' : '#8b5cf6'
                    }}>
                      {quest.difficulty}
                    </span>
                  </div>

                  {quest.status === 'active' && quest.progress > 0 && (
                    <div className="quest-list-progress">
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${quest.progress}%` }} />
                      </div>
                      <span className="progress-text">{quest.progress}%</span>
                    </div>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Quest Details Panel (Right Side or Bottom) */}
      {selectedQuest && (
        <div className="quest-details-panel">
          <Card variant="elevated" className="quest-details-card">
            <CardHeader 
              title={selectedQuest.title}
              action={
                <Badge 
                  variant={
                    selectedQuest.status === 'available' ? 'info' :
                    selectedQuest.status === 'active' ? 'success' :
                    selectedQuest.status === 'completed' ? 'primary' : 'secondary'
                  }
                  pill
                >
                  {selectedQuest.status}
                </Badge>
              }
            />
            <CardBody>
              {/* Quest Description */}
              <div className="quest-detail-section">
                <h3>📖 Description</h3>
                <p>{selectedQuest.description}</p>
              </div>

              {/* Quest Info */}
              <div className="quest-detail-section">
                <h3>ℹ️ Quest Information</h3>
                <div className="info-grid">
                  <div className="info-item">
                    <span className="info-label">World:</span>
                    <span className="info-value">
                      {worlds.find(w => w.id === selectedQuest.worldId)?.icon}{' '}
                      {worlds.find(w => w.id === selectedQuest.worldId)?.name}
                    </span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Type:</span>
                    <Badge variant="secondary">{selectedQuest.type}</Badge>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Difficulty:</span>
                    <Badge variant={
                      selectedQuest.difficulty === 'easy' ? 'success' :
                      selectedQuest.difficulty === 'medium' ? 'warning' :
                      selectedQuest.difficulty === 'hard' ? 'danger' : 'primary'
                    }>
                      {selectedQuest.difficulty}
                    </Badge>
                  </div>
                  {selectedQuest.progress > 0 && (
                    <div className="info-item">
                      <span className="info-label">Progress:</span>
                      <span className="info-value">{selectedQuest.progress}%</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Rewards - Collapsible */}
              <CollapsibleSection title="🎁 Rewards" badge={selectedQuest.rewards.items.length.toString()} defaultOpen={true}>
                <div className="rewards-display">
                  <div className="reward-item">
                    <span className="reward-icon">⭐</span>
                    <span className="reward-text">{selectedQuest.rewards.experience} Experience</span>
                  </div>
                  <div className="reward-item">
                    <span className="reward-icon">💰</span>
                    <span className="reward-text">{selectedQuest.rewards.coins} Coins</span>
                  </div>
                  {selectedQuest.rewards.items.map((item, idx) => (
                    <div key={idx} className="reward-item">
                      <span className="reward-icon">🎁</span>
                      <span className="reward-text">{item}</span>
                    </div>
                  ))}
                </div>
              </CollapsibleSection>

              {/* Objectives - Collapsible */}
              <CollapsibleSection title="🎯 Objectives" badge="3" defaultOpen={false}>
                <div className="objectives-list">
                  <div className="objective-item">
                    <input type="checkbox" checked={selectedQuest.progress > 30} readOnly />
                    <span>Reach the forest clearing</span>
                  </div>
                  <div className="objective-item">
                    <input type="checkbox" checked={selectedQuest.progress > 60} readOnly />
                    <span>Find the ancient artifact</span>
                  </div>
                  <div className="objective-item">
                    <input type="checkbox" checked={selectedQuest.progress >= 100} readOnly />
                    <span>Return to quest giver</span>
                  </div>
                </div>
              </CollapsibleSection>

              {/* Requirements - Collapsible */}
              <CollapsibleSection title="📋 Requirements" defaultOpen={false}>
                <div className="requirements-list">
                  <div className="requirement-item">
                    <span className="req-icon">✅</span>
                    <span>Minimum Level: {selectedQuest.difficulty === 'easy' ? '1' : selectedQuest.difficulty === 'medium' ? '5' : selectedQuest.difficulty === 'hard' ? '10' : '15'}</span>
                  </div>
                  <div className="requirement-item">
                    <span className="req-icon">✅</span>
                    <span>Pet Bond: 50%+</span>
                  </div>
                  {selectedQuest.worldId !== 'home' && (
                    <div className="requirement-item">
                      <span className="req-icon">✅</span>
                      <span>World Unlocked</span>
                    </div>
                  )}
                </div>
              </CollapsibleSection>

              {/* Action Buttons */}
              <div className="quest-actions">
                {selectedQuest.status === 'available' && (
                  <Button 
                    variant="primary" 
                    fullWidth
                    onClick={() => handleStartQuest(selectedQuest.id)}
                  >
                    🚀 Start Quest
                  </Button>
                )}
                {selectedQuest.status === 'active' && (
                  <>
                    <Button 
                      variant="success" 
                      fullWidth
                      onClick={() => alert('Continue quest')}
                    >
                      ▶️ Continue Quest
                    </Button>
                    <Button 
                      variant="secondary" 
                      fullWidth
                      onClick={() => alert('Abandon quest')}
                    >
                      ❌ Abandon
                    </Button>
                  </>
                )}
                {selectedQuest.status === 'completed' && (
                  <Button variant="primary" fullWidth disabled>
                    ✅ Completed
                  </Button>
                )}
                {selectedQuest.status === 'locked' && (
                  <Button variant="secondary" fullWidth disabled>
                    🔒 Locked
                  </Button>
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  )
}

