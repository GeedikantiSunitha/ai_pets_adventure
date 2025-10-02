'use client'

import React from 'react'
import { QuestSelection } from '@/ui/QuestSelection'

export default function QuestsPage() {
  const handleQuestStart = (questId: string) => {
    console.log('Starting quest:', questId)
    // In real implementation, this would:
    // - Load quest data from QuestManager
    // - Navigate to game page with quest active
    // - Initialize quest objectives
  }

  const handleWorldSelect = (worldId: string) => {
    console.log('Selected world:', worldId)
    // Track world selection for analytics
  }

  return (
    <QuestSelection 
      onQuestStart={handleQuestStart}
      onWorldSelect={handleWorldSelect}
    />
  )
}

