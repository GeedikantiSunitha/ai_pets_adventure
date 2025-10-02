'use client'

import React, { useState, useEffect, useRef } from 'react'
import { GameEngine } from '@/core/GameEngine'
import { EventManager } from '@/core/EventManager'
import { InputManager } from '@/core/InputManager'
import { PlayerController } from '@/core/PlayerController'
import { Player } from '@/entities/Player'
import { KeyboardInputHandler } from '@/core/KeyboardInputHandler'
import { MouseInputHandler } from '@/core/MouseInputHandler'
import { TouchInputHandler } from '@/core/TouchInputHandler'

export default function TestInputPage() {
  const [logs, setLogs] = useState<string[]>([])
  const [gameEngine, setGameEngine] = useState<GameEngine | null>(null)
  const [inputManager, setInputManager] = useState<InputManager | null>(null)
  const [playerController, setPlayerController] = useState<PlayerController | null>(null)
  const [player, setPlayer] = useState<Player | null>(null)
  const [keyboardHandler, setKeyboardHandler] = useState<KeyboardInputHandler | null>(null)
  const [mouseHandler, setMouseHandler] = useState<MouseInputHandler | null>(null)
  const [touchHandler, setTouchTouchHandler] = useState<TouchInputHandler | null>(null)
  const [eventManager, setEventManager] = useState<EventManager | null>(null)
  
  const [isInitialized, setIsInitialized] = useState(false)
  const [activeKeys, setActiveKeys] = useState<Set<string>>(new Set())
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [touchPoints, setTouchPoints] = useState<any[]>([])
  const [voiceCommands, setVoiceCommands] = useState<string[]>([])
  
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameAreaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    initializeInputTest()
    return () => {
      if (gameEngine) {
        gameEngine.stop()
      }
    }
  }, [])

  const initializeInputTest = async () => {
    try {
      addLog('🚀 Initializing Input Test System...')
      
      // Initialize Event Manager
      const eventMgr = EventManager.getInstance()
      setEventManager(eventMgr)
      addLog('✅ Event Manager initialized')
      
      // Initialize Game Engine
      const engine = new GameEngine({
        enableSystems: ['input', 'ai', 'physics', 'rendering'],
        enableDebugMode: true
      }, eventMgr)
      setGameEngine(engine)
      addLog('✅ Game Engine initialized')
      
      // Initialize Player
      const testPlayer = new Player('test_player_001', 'Test Player')
      setPlayer(testPlayer)
      addLog('✅ Test Player created')
      
      // Initialize Input Manager
      const inputMgr = new InputManager(
        engine.getSystemManager().getSystem('input') as any,
        eventMgr
      )
      setInputManager(inputMgr)
      addLog('✅ Input Manager initialized')
      
      // Initialize Player Controller
      const playerCtrl = new PlayerController(testPlayer, eventMgr, inputMgr)
      setPlayerController(playerCtrl)
      addLog('✅ Player Controller initialized')
      
      // Initialize Keyboard Handler
      const keyboardHdlr = new KeyboardInputHandler(eventMgr, {
        enableKeyRepeat: true,
        keyRepeatDelay: 500,
        keyRepeatInterval: 50,
        preventDefaultOnGameKeys: true,
        enableAccessibility: true
      })
      setKeyboardHandler(keyboardHdlr)
      addLog('✅ Keyboard Handler initialized')
      
      // Initialize Mouse Handler
      const mouseHdlr = new MouseInputHandler(eventMgr, {
        enableClickTracking: true,
        enableDragTracking: true,
        enableHoverTracking: true,
        enableWheelTracking: true,
        clickThreshold: 5,
        doubleClickDelay: 300,
        dragThreshold: 10,
        hoverDelay: 150,
        preventDefaultOnGameButtons: true,
        enableAccessibility: true
      })
      setMouseHandler(mouseHdlr)
      addLog('✅ Mouse Handler initialized')
      
      // Initialize Touch Handler
      const touchHdlr = new TouchInputHandler(eventMgr, {
        enableTapTracking: true,
        enableSwipeTracking: true,
        enableMultiTouch: true,
        enableGestureRecognition: true,
        tapThreshold: 10,
        doubleTapDelay: 300,
        longPressThreshold: 500,
        swipeThreshold: 50,
        swipeVelocityThreshold: 0.5,
        preventDefaultOnGameTouches: true,
        enableAccessibility: true,
        minimumTouchTarget: 44
      })
      setTouchTouchHandler(touchHdlr)
      addLog('✅ Touch Handler initialized')
      
      // Setup event listeners
      setupEventListeners(eventMgr)
      
      // Start the game engine
      engine.start()
      addLog('✅ Game Engine started')
      
      setIsInitialized(true)
      addLog('🎉 Input Test System fully initialized!')
      addLog('')
      addLog('🎮 TEST INSTRUCTIONS:')
      addLog('• Press WASD keys to test movement')
      addLog('• Click and drag in the game area')
      addLog('• Use touch gestures on mobile')
      addLog('• Try voice commands (if supported)')
      addLog('')
      
    } catch (error) {
      addLog(`❌ Initialization failed: ${error}`)
      console.error('Input test initialization error:', error)
    }
  }

  const setupEventListeners = (eventMgr: EventManager) => {
    // Keyboard events
    eventMgr.on('keyboard:key-pressed', (data) => {
      setActiveKeys(prev => new Set([...prev, data.key]))
      addLog(`⌨️ Key pressed: ${data.key} (${data.action || 'unknown'})`)
    })
    
    eventMgr.on('keyboard:key-released', (data) => {
      setActiveKeys(prev => {
        const newSet = new Set(prev)
        newSet.delete(data.key)
        return newSet
      })
      addLog(`⌨️ Key released: ${data.key}`)
    })
    
    eventMgr.on('gameAction', (data) => {
      addLog(`🎮 Game action: ${data.action} (from ${data.source})`)
    })
    
    // Mouse events
    eventMgr.on('mouse:click', (data) => {
      addLog(`🖱️ Mouse click: ${data.button} at (${data.x}, ${data.y})`)
    })
    
    eventMgr.on('mouse:move', (data) => {
      setMousePosition({ x: data.x, y: data.y })
    })
    
    eventMgr.on('mouse:drag', (data) => {
      addLog(`🖱️ Mouse drag: ${data.button} from (${data.startX}, ${data.startY}) to (${data.x}, ${data.y})`)
    })
    
    // Touch events
    eventMgr.on('touch:tap', (data) => {
      addLog(`👆 Touch tap at (${data.x}, ${data.y})`)
    })
    
    eventMgr.on('touch:swipe', (data) => {
      addLog(`👆 Touch swipe: ${data.direction} (${data.distance}px)`)
    })
    
    eventMgr.on('touch:multi-touch', (data) => {
      setTouchPoints(data.touches)
      addLog(`👆 Multi-touch: ${data.touches.length} points`)
    })
    
    // Player movement events
    eventMgr.on('player:move', (data) => {
      addLog(`🚶 Player moved: ${data.direction} (${data.velocity.x}, ${data.velocity.y})`)
    })
    
    eventMgr.on('player:action', (data) => {
      addLog(`🎯 Player action: ${data.action}`)
    })
  }

  const testWASDMovement = () => {
    addLog('🎮 Testing WASD Movement Controls...')
    addLog('Press W, A, S, D keys to test movement')
    
    if (keyboardHandler) {
      const movementVector = keyboardHandler.getMovementVector()
      addLog(`Current movement vector: (${movementVector.x}, ${movementVector.y})`)
      
      const isMoving = keyboardHandler.isMovementKeyPressed()
      addLog(`Movement key pressed: ${isMoving}`)
    }
  }

  const testMouseControls = () => {
    addLog('🖱️ Testing Mouse Controls...')
    addLog('Click and drag in the game area to test mouse controls')
    
    if (mouseHandler) {
      const mouseState = mouseHandler.getMouseState()
      addLog(`Mouse state: ${JSON.stringify(mouseState)}`)
    }
  }

  const testTouchControls = () => {
    addLog('👆 Testing Touch Controls...')
    addLog('Use touch gestures on mobile devices')
    
    if (touchHandler) {
      const touchState = touchHandler.getTouchState()
      addLog(`Touch state: ${JSON.stringify(touchState)}`)
    }
  }

  const testVoiceCommands = () => {
    addLog('🎤 Testing Voice Commands...')
    addLog('Voice recognition requires browser support')
    
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      addLog('✅ Speech recognition is supported')
      addLog('Try saying: "move forward", "attack", "jump"')
    } else {
      addLog('❌ Speech recognition not supported in this browser')
    }
  }

  const testAllInputs = () => {
    addLog('🧪 Running Complete Input Test Suite...')
    testWASDMovement()
    testMouseControls()
    testTouchControls()
    testVoiceCommands()
  }

  const clearLogs = () => {
    setLogs([])
  }

  const addLog = (message: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${message}`])
  }

  const getActiveKeysDisplay = () => {
    if (activeKeys.size === 0) return 'None'
    return Array.from(activeKeys).join(', ')
  }

  return (
    <div style={{
      margin: 0,
      padding: '20px',
      fontFamily: 'Arial, sans-serif',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      minHeight: '100vh',
      color: 'white'
    }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem', textAlign: 'center' }}>
        🎮 Phase 2 Input Controls Test
      </h1>
      
      <div style={{
        background: 'rgba(255,255,255,0.1)',
        padding: '2rem',
        borderRadius: '1rem',
        marginBottom: '2rem',
        maxWidth: '1200px',
        margin: '0 auto 2rem auto'
      }}>
        <h2 style={{ color: '#FFD700', marginBottom: '1rem' }}>🎯 Test Status</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong>System Status:</strong><br />
            {isInitialized ? '✅ Initialized' : '❌ Not Initialized'}
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong>Active Keys:</strong><br />
            {getActiveKeysDisplay()}
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong>Mouse Position:</strong><br />
            ({mousePosition.x}, {mousePosition.y})
          </div>
          <div style={{ background: 'rgba(255,255,255,0.1)', padding: '1rem', borderRadius: '0.5rem' }}>
            <strong>Touch Points:</strong><br />
            {touchPoints.length} active
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <button
            onClick={testWASDMovement}
            disabled={!isInitialized}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#4CAF50',
              color: 'white',
              fontSize: '1rem',
              cursor: isInitialized ? 'pointer' : 'not-allowed',
              opacity: isInitialized ? 1 : 0.5
            }}
          >
            ⌨️ Test WASD
          </button>
          
          <button
            onClick={testMouseControls}
            disabled={!isInitialized}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#2196F3',
              color: 'white',
              fontSize: '1rem',
              cursor: isInitialized ? 'pointer' : 'not-allowed',
              opacity: isInitialized ? 1 : 0.5
            }}
          >
            🖱️ Test Mouse
          </button>
          
          <button
            onClick={testTouchControls}
            disabled={!isInitialized}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#FF9800',
              color: 'white',
              fontSize: '1rem',
              cursor: isInitialized ? 'pointer' : 'not-allowed',
              opacity: isInitialized ? 1 : 0.5
            }}
          >
            👆 Test Touch
          </button>
          
          <button
            onClick={testVoiceCommands}
            disabled={!isInitialized}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#9C27B0',
              color: 'white',
              fontSize: '1rem',
              cursor: isInitialized ? 'pointer' : 'not-allowed',
              opacity: isInitialized ? 1 : 0.5
            }}
          >
            🎤 Test Voice
          </button>
          
          <button
            onClick={testAllInputs}
            disabled={!isInitialized}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#F44336',
              color: 'white',
              fontSize: '1rem',
              cursor: isInitialized ? 'pointer' : 'not-allowed',
              opacity: isInitialized ? 1 : 0.5
            }}
          >
            🧪 Test All
          </button>
          
          <button
            onClick={clearLogs}
            style={{
              padding: '1rem',
              borderRadius: '0.5rem',
              border: 'none',
              background: '#607D8B',
              color: 'white',
              fontSize: '1rem',
              cursor: 'pointer'
            }}
          >
            🗑️ Clear Logs
          </button>
        </div>

        {/* Game Area for Testing */}
        <div
          ref={gameAreaRef}
          style={{
            width: '100%',
            height: '300px',
            background: 'rgba(0,0,0,0.3)',
            border: '2px dashed rgba(255,255,255,0.5)',
            borderRadius: '0.5rem',
            marginBottom: '2rem',
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.2rem',
            color: 'rgba(255,255,255,0.7)'
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div>🎮 Game Test Area</div>
            <div style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Click, drag, and use keyboard controls here
            </div>
            <div style={{ fontSize: '0.8rem', marginTop: '0.5rem', opacity: 0.7 }}>
              Mouse: ({mousePosition.x}, {mousePosition.y})
            </div>
          </div>
        </div>

        {/* Test Logs */}
        <div style={{
          background: 'rgba(0,0,0,0.3)',
          padding: '1rem',
          borderRadius: '0.5rem',
          maxHeight: '400px',
          overflowY: 'auto'
        }}>
          <h3 style={{ color: '#FFD700', marginBottom: '1rem' }}>📊 Test Logs</h3>
          <div style={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
            {logs.length === 0 ? (
              <div style={{ color: 'rgba(255,255,255,0.5)', fontStyle: 'italic' }}>
                No test logs yet. Click a test button to start testing input controls.
              </div>
            ) : (
              logs.map((log, index) => (
                <div key={index} style={{ marginBottom: '0.25rem', wordBreak: 'break-word' }}>
                  {log}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
