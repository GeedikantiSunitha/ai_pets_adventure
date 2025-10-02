'use client'

import React, { useState, useEffect } from 'react'
import { HomeBase, PlayerStats } from '@/ui/components'

export default function HomePage() {
  const [playerStats, setPlayerStats] = useState<PlayerStats>({
    name: 'Adventurer',
    level: 5,
    experience: 250,
    nextLevelXP: 500,
    coins: 1250,
    orbs: 45,
    petBond: 75
  })

  const [activeQuests] = useState(3)
  const [notifications] = useState(2)

  return (
    <HomeBase 
      playerStats={playerStats}
      activeQuestsCount={activeQuests}
      unreadNotifications={notifications}
      onNavigate={(destination) => {
        console.log('Navigating to:', destination)
        // Navigation handled by useNavigation hook in HomeBase
      }}
    />
  )
}

