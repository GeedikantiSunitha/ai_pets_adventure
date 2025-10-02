'use client'

import React, { useState, useEffect } from 'react'
import { GameplayInterface, ActiveQuest } from '@/ui/components'
import { useRouter } from 'next/navigation'

export default function GameplayPage() {
  const router = useRouter()
  const [isPaused, setIsPaused] = useState(false)
  const [playerState, setPlayerState] = useState({
    health: 85,
    maxHealth: 100,
    energy: 65,
    maxEnergy: 100,
    position: { x: 150, y: 200 }
  })
  
  const [petState, setPetState] = useState({
    name: 'Sparky',
    health: 95,
    maxHealth: 100,
    mood: 'excited' as const,
    currentAction: 'following'
  })

  // Active quest with objectives
  const activeQuest: ActiveQuest = {
    id: 'forest_quest_1',
    title: 'Lost in the Woods',
    progress: 45,
    timeLimit: 600, // 10 minutes
    objectives: [
      {
        id: 'obj_1',
        description: 'Find the forest clearing',
        completed: true,
        progress: 1,
        target: 1
      },
      {
        id: 'obj_2',
        description: 'Collect 5 mystical mushrooms',
        completed: false,
        progress: 3,
        target: 5
      },
      {
        id: 'obj_3',
        description: 'Solve the ancient tree puzzle',
        completed: false,
        progress: 0,
        target: 1
      }
    ]
  }

  // Simulate game updates
  useEffect(() => {
    if (isPaused) return

    const interval = setInterval(() => {
      // Simulate energy drain
      setPlayerState(prev => ({
        ...prev,
        energy: Math.max(0, prev.energy - 0.1)
      }))
      
      // Simulate objective progress
      // In real implementation, this would be based on actual game events
    }, 1000)

    return () => clearInterval(interval)
  }, [isPaused])

  const handlePause = () => {
    setIsPaused(true)
  }

  const handleResume = () => {
    setIsPaused(false)
  }

  const handleQuit = () => {
    if (confirm('Are you sure you want to quit? Progress will be saved.')) {
      router.push('/home')
    }
  }

  return (
    <div style={{ background: '#000', width: '100vw', height: '100vh', position: 'fixed', top: 0, left: 0 }}>
      {/* Game Canvas Placeholder */}
      <div style={{
        width: '100%',
        height: '100%',
        background: 'linear-gradient(135deg, #1a5f3e 0%, #2d7a4f 50%, #1a5f3e 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '3rem',
        color: 'rgba(255,255,255,0.3)'
      }}>
        🌲 Game World Here 🌲
      </div>

      {/* Overlay Gameplay Interface */}
      <GameplayInterface
        activeQuest={activeQuest}
        playerState={playerState}
        petState={petState}
        isPaused={isPaused}
        onPause={handlePause}
        onResume={handleResume}
        onQuit={handleQuit}
        showMinimap={true}
      />
    </div>
  )
}

