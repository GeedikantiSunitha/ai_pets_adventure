'use client'

import React, { useState } from 'react'
import { ResultsScreen, QuestRewards, ProgressionUpdate } from '@/ui/components'
import { useRouter } from 'next/navigation'

export default function ResultsPage() {
  const router = useRouter()
  const [showSuccess, setShowSuccess] = useState(true)

  // Success Example with Level Up
  const successRewards: QuestRewards = {
    experience: 1500,
    coins: 350,
    orbs: 25,
    items: [
      {
        id: 'item_1',
        name: 'Mystic Sword',
        rarity: 'epic',
        icon: '⚔️',
        quantity: 1
      },
      {
        id: 'item_2',
        name: 'Health Potion',
        rarity: 'common',
        icon: '🧪',
        quantity: 5
      },
      {
        id: 'item_3',
        name: 'Phoenix Feather',
        rarity: 'legendary',
        icon: '🪶',
        quantity: 1
      },
      {
        id: 'item_4',
        name: 'Ancient Scroll',
        rarity: 'rare',
        icon: '📜',
        quantity: 2
      }
    ],
    achievements: [
      'Speed Demon - Complete quest under 5 minutes',
      'Collector - Find all hidden items',
      'Perfect Victory - Complete without taking damage'
    ],
    unlocks: ['New World: Crystal Caverns']
  }

  const successProgression: ProgressionUpdate = {
    levelUp: {
      oldLevel: 14,
      newLevel: 15,
      newSkillPoints: 3
    },
    petBondIncrease: 15,
    worldUnlocked: 'Crystal Caverns',
    skillsUnlocked: ['Fireball Mastery', 'Shield Wall']
  }

  // Failure Example
  const failureRewards: QuestRewards = {
    experience: 200,
    coins: 50,
    orbs: 0,
    items: [
      {
        id: 'item_5',
        name: 'Consolation Potion',
        rarity: 'common',
        icon: '💊',
        quantity: 1
      }
    ],
    achievements: [],
    unlocks: []
  }

  const handleContinue = () => {
    router.push('/home')
  }

  const handleReplay = () => {
    router.push('/gameplay')
  }

  const toggleResult = () => {
    setShowSuccess(!showSuccess)
  }

  return (
    <div style={{ position: 'relative' }}>
      {/* Toggle Button for Demo */}
      <button
        onClick={toggleResult}
        style={{
          position: 'fixed',
          top: '1rem',
          right: '1rem',
          zIndex: 1001,
          padding: '0.75rem 1.5rem',
          background: 'rgba(99, 102, 241, 0.9)',
          color: 'white',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 600,
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
        }}
      >
        {showSuccess ? '❌ Show Failure' : '✅ Show Success'}
      </button>

      {showSuccess ? (
        <ResultsScreen
          questTitle="The Dragon's Lair"
          questType="story"
          success={true}
          completionTime={287} // 4:47
          performance="perfect"
          rewards={successRewards}
          progression={successProgression}
          onContinue={handleContinue}
          onReplay={handleReplay}
          showDetails={true}
        />
      ) : (
        <ResultsScreen
          questTitle="The Dragon's Lair"
          questType="story"
          success={false}
          completionTime={145} // 2:25
          performance="okay"
          rewards={failureRewards}
          onContinue={handleContinue}
          showDetails={true}
        />
      )}
    </div>
  )
}

