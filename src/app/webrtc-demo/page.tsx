'use client'

import React, { useState, useEffect, useRef } from 'react'
import { EventManager } from '@/core/EventManager'
import { PWAWebRTCSystem } from '@/core/PWAWebRTCSystem'
import { Card, CardBody, Button, Badge } from '@/ui/components'
import './WebRTCDemo.css'

export default function WebRTCDemo() {
  const [eventManager] = useState(() => new EventManager())
  const [webRTCSystem] = useState(() => PWAWebRTCSystem.getInstance(eventManager))
  const [isConnected, setIsConnected] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [playerName, setPlayerName] = useState('Player')
  const [connectionStats, setConnectionStats] = useState(webRTCSystem.getConnectionStats())
  const [fallbackStats, setFallbackStats] = useState(webRTCSystem.getFallbackStats())
  const [offlineQueueStats, setOfflineQueueStats] = useState(webRTCSystem.getOfflineQueueStats())
  const [backgroundSyncStats, setBackgroundSyncStats] = useState(webRTCSystem.getBackgroundSyncStats())
  const [progressiveEnhancementStats, setProgressiveEnhancementStats] = useState(webRTCSystem.getProgressiveEnhancementStats())
  const [connectionManagerStats, setConnectionManagerStats] = useState(webRTCSystem.getConnectionManagerStats())
  const [allConnections, setAllConnections] = useState(webRTCSystem.getAllConnections())
  const [activeConnections, setActiveConnections] = useState(webRTCSystem.getActiveConnections())
  const [primaryConnection, setPrimaryConnection] = useState(webRTCSystem.getPrimaryConnection())
  const [currentEnhancementLevel, setCurrentEnhancementLevel] = useState(webRTCSystem.getCurrentEnhancementLevel())
  const [capabilities, setCapabilities] = useState(webRTCSystem.getCapabilities())
  const [availableFeatures, setAvailableFeatures] = useState(webRTCSystem.getAvailableFeatures())
  const [unavailableFeatures, setUnavailableFeatures] = useState(webRTCSystem.getUnavailableFeatures())
  const [connectionState, setConnectionState] = useState(webRTCSystem.getConnectionState())
  const [syncTasks, setSyncTasks] = useState(webRTCSystem.getSyncTasks())
  const [queuedActions, setQueuedActions] = useState(webRTCSystem.getQueuedActions())
  const [isFallbackMode, setIsFallbackMode] = useState(webRTCSystem.isFallbackMode())
  const [isDeviceOffline, setIsDeviceOffline] = useState(webRTCSystem.isDeviceOffline())
  const [serverRelayInfo, setServerRelayInfo] = useState(webRTCSystem.getServerRelayInfo())
  const [roomStats, setRoomStats] = useState(webRTCSystem.getRoomStats())
  const [allRooms, setAllRooms] = useState(webRTCSystem.getAllRooms())
  const [activeRooms, setActiveRooms] = useState(webRTCSystem.getActiveRooms())
  const [currentRoom, setCurrentRoom] = useState<any>(null)
  const [playerRoom, setPlayerRoom] = useState<string | undefined>(undefined)
  const [newRoomQuestId, setNewRoomQuestId] = useState('quest_001')
  const [newRoomQuestName, setNewRoomQuestName] = useState('Dragon Slayer')
  const [newRoomMaxPlayers, setNewRoomMaxPlayers] = useState(4)
  const [joinRoomId, setJoinRoomId] = useState('')
  const [positionSyncStats, setPositionSyncStats] = useState(webRTCSystem.getPositionSyncStats())
  const [allPlayerPositions, setAllPlayerPositions] = useState(webRTCSystem.getAllPlayerPositions())
  const [allPetPositions, setAllPetPositions] = useState(webRTCSystem.getAllPetPositions())
  const [positionHistory, setPositionHistory] = useState(webRTCSystem.getPositionHistory())
  const [demoPlayerPosition, setDemoPlayerPosition] = useState({ x: 0, y: 0, z: 0 })
  const [demoPetPosition, setDemoPetPosition] = useState({ x: 0, y: 0, z: 0 })
  const [chatStats, setChatStats] = useState(webRTCSystem.getChatStats())
  const [allChatChannels, setAllChatChannels] = useState(webRTCSystem.getAllChatChannels())
  const [chatMessages, setChatMessages] = useState(webRTCSystem.getChatMessageHistory())
  const [activeChatUsers, setActiveChatUsers] = useState(webRTCSystem.getActiveChatUsers())
  const [chatInput, setChatInput] = useState('')
  const [selectedChannel, setSelectedChannel] = useState('global')
  const [matchmakingStats, setMatchmakingStats] = useState(webRTCSystem.getMatchmakingStats())
  const [allPlayerProfiles, setAllPlayerProfiles] = useState(webRTCSystem.getAllPlayerProfiles())
  const [matchmakingQueue, setMatchmakingQueue] = useState(webRTCSystem.getMatchmakingQueue())
  const [activeMatches, setActiveMatches] = useState(webRTCSystem.getActiveMatches())
  const [matchHistory, setMatchHistory] = useState(webRTCSystem.getMatchHistory())
  const [matchmakingPreferences, setMatchmakingPreferences] = useState({
    maxWaitTime: 300000,
    skillTolerance: 0.2,
    preferredTeamSize: 4,
    region: 'global',
    language: 'en',
    playStyle: 'balanced',
    experienceLevel: 'intermediate'
  })
  const [stateSyncStats, setStateSyncStats] = useState(webRTCSystem.getStateSyncStats())
  const [allGameStates, setAllGameStates] = useState(webRTCSystem.getAllGameStates())
  const [stateConflicts, setStateConflicts] = useState(webRTCSystem.getStateConflicts())
  const [pendingActions, setPendingActions] = useState<any[]>([])
  const [pendingBehaviors, setPendingBehaviors] = useState<any[]>([])
  const [currentGameId, setCurrentGameId] = useState('demo_game_001')
  const [latencyCompensationStats, setLatencyCompensationStats] = useState(webRTCSystem.getLatencyCompensationStats())
  const [currentLatency, setCurrentLatency] = useState(webRTCSystem.getCurrentLatency())
  const [latencyMeasurements, setLatencyMeasurements] = useState(webRTCSystem.getLatencyMeasurements())
  const [predictionStates, setPredictionStates] = useState<any[]>([])
  const [lagCompensationQueue, setLagCompensationQueue] = useState(webRTCSystem.getLagCompensationQueue())
  const [activePlayers, setActivePlayers] = useState<any[]>([])
  const [antiCheatStats, setAntiCheatStats] = useState(webRTCSystem.getAntiCheatStats())
  const [cheatDetections, setCheatDetections] = useState<any[]>([])
  const [bannedPlayers, setBannedPlayers] = useState<any[]>([])
  const [testPlayerId, setTestPlayerId] = useState('test_player_001')
  
  // Fallback Handling State
  const [connectionQuality, setConnectionQuality] = useState(webRTCSystem.getCurrentConnectionQuality())
  const [networkMetrics, setNetworkMetrics] = useState(webRTCSystem.getNetworkMetrics())
  const [currentFallbackMode, setCurrentFallbackMode] = useState(webRTCSystem.getCurrentFallbackMode())
  const [allFallbackModes, setAllFallbackModes] = useState(webRTCSystem.getAllFallbackModes())
  const [connectionQualityHistory, setConnectionQualityHistory] = useState(webRTCSystem.getConnectionQualityHistory())
  const [connectionQualityStats, setConnectionQualityStats] = useState(webRTCSystem.getConnectionQualityStats())
  const [currentSyncRate, setCurrentSyncRate] = useState(webRTCSystem.getCurrentSyncRate())
  const [targetSyncRate, setTargetSyncRate] = useState(webRTCSystem.getTargetSyncRate())
  const [syncState, setSyncState] = useState(webRTCSystem.getSyncState())
  const [syncMetrics, setSyncMetrics] = useState(webRTCSystem.getSyncMetrics())
  const [rateHistory, setRateHistory] = useState(webRTCSystem.getRateHistory())
  const [performanceHistory, setPerformanceHistory] = useState(webRTCSystem.getPerformanceHistory())
  const [currentMode, setCurrentMode] = useState(webRTCSystem.getCurrentMode())
  const [previousMode, setPreviousMode] = useState(webRTCSystem.getPreviousMode())
  const [modeHistory, setModeHistory] = useState(webRTCSystem.getModeHistory())
  const [fallbackStats, setFallbackStats] = useState(webRTCSystem.getFallbackStats())
  const [modeDistribution, setModeDistribution] = useState(webRTCSystem.getModeDistribution())
  const [fallbackConfig, setFallbackConfig] = useState(webRTCSystem.getFallbackConfig())
  const [manualOverrides, setManualOverrides] = useState(webRTCSystem.getManualOverrides())
  const [isRecovering, setIsRecovering] = useState(webRTCSystem.isRecoveryInProgress())
  const [recoveryAttempts, setRecoveryAttempts] = useState(webRTCSystem.getRecoveryAttempts())
  const [logs, setLogs] = useState<Array<{type: string, message: string, timestamp: number}>>([])
  const logsEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Setup event listeners
    const handleConnectionChange = (data: any) => {
      setIsConnected(data.connected)
      addLog('info', `Connection status: ${data.connected ? 'Connected' : 'Disconnected'}`)
    }

    const handlePlayerConnected = (data: any) => {
      addLog('info', `Player connected: ${data.peerId}`)
      updateActivePlayers()
    }

    const handlePlayerDisconnected = (data: any) => {
      addLog('info', `Player disconnected: ${data.peerId}`)
      updateActivePlayers()
    }

    const handleChatMessage = (data: any) => {
      setChatMessages(prev => [...prev, {
        peerId: data.peerId,
        message: data.message,
        timestamp: data.timestamp
      }])
      addLog('info', `Chat message from ${data.peerId}: ${data.message}`)
    }

    const handlePlayerAction = (data: any) => {
      addLog('info', `Player action from ${data.peerId}: ${data.action}`)
    }

    const handlePlayerStateUpdate = (data: any) => {
      updateActivePlayers()
    }

    const handleFallbackActivated = () => {
      setIsFallbackMode(true)
      addLog('warning', 'WebSocket fallback activated - P2P connection failed')
    }

    const handleFallbackDeactivated = () => {
      setIsFallbackMode(false)
      addLog('success', 'WebSocket fallback deactivated - P2P connection restored')
    }

    // Room management event handlers
    const handleRoomCreated = (data: any) => {
      addLog('info', `Room created: ${data.roomId} (${data.questInstance.questName})`)
      updateRoomStats()
    }

    const handlePlayerJoinedRoom = (data: any) => {
      addLog('info', `Player joined room: ${data.playerInfo.playerName} -> ${data.roomId}`)
      updateRoomStats()
    }

    const handlePlayerLeftRoom = (data: any) => {
      addLog('info', `Player left room: ${data.playerInfo.playerName} -> ${data.roomId}`)
      updateRoomStats()
    }

    const handleRoomStarted = (data: any) => {
      addLog('success', `Room started: ${data.roomId}`)
      updateRoomStats()
    }

    const handleRoomCompleted = (data: any) => {
      addLog('success', `Room completed: ${data.roomId} (success: ${data.success})`)
      updateRoomStats()
    }

    const updateRoomStats = () => {
      setRoomStats(webRTCSystem.getRoomStats())
      setAllRooms(webRTCSystem.getAllRooms())
      setActiveRooms(webRTCSystem.getActiveRooms())
      setPlayerRoom(webRTCSystem.getPlayerRoom('player_001')) // Using demo player ID
    }

    // Position Sync event handlers
    const handlePositionsSynced = (data: any) => {
      addLog('info', `Positions synced: ${data.snapshot.players.size} players, ${data.snapshot.pets.size} pets`)
      updatePositionStats()
    }

    const handlePositionsReceived = (data: any) => {
      addLog('info', `Positions received: ${data.snapshot.players.size} players, ${data.snapshot.pets.size} pets`)
      updatePositionStats()
    }

    const handlePlayerPositionUpdated = (data: any) => {
      addLog('debug', `Player position updated: ${data.playerId}`)
      updatePositionStats()
    }

    const handlePetPositionUpdated = (data: any) => {
      addLog('debug', `Pet position updated: ${data.petId}`)
      updatePositionStats()
    }

    const handlePositionCorrected = (data: any) => {
      addLog('info', `Position corrected: ${data.entityId} (distance: ${data.distance.toFixed(2)})`)
      updatePositionStats()
    }

    const updatePositionStats = () => {
      setPositionSyncStats(webRTCSystem.getPositionSyncStats())
      setAllPlayerPositions(webRTCSystem.getAllPlayerPositions())
      setAllPetPositions(webRTCSystem.getAllPetPositions())
      setPositionHistory(webRTCSystem.getPositionHistory())
    }

    // Chat System event handlers
    const handleChatMessageSent = (data: any) => {
      addLog('info', `Chat message sent: ${data.message.senderName}: ${data.message.content}`)
      updateChatStats()
    }

    const handleChatMessageReceived = (data: any) => {
      addLog('info', `Chat message received: ${data.message.senderName}: ${data.message.content}`)
      updateChatStats()
    }

    const handleChatChannelCreated = (data: any) => {
      addLog('info', `Chat channel created: ${data.channel.name}`)
      updateChatStats()
    }

    const handleChatReactionAdded = (data: any) => {
      addLog('debug', `Chat reaction added: ${data.emoji} by ${data.userId}`)
      updateChatStats()
    }

    const updateChatStats = () => {
      setChatStats(webRTCSystem.getChatStats())
      setAllChatChannels(webRTCSystem.getAllChatChannels())
      setChatMessages(webRTCSystem.getChatMessageHistory())
      setActiveChatUsers(webRTCSystem.getActiveChatUsers())
    }

    // Matchmaking System event handlers
    const handleMatchmakingProfileCreated = (data: any) => {
      addLog('info', `Matchmaking profile created: ${data.profile.playerName}`)
      updateMatchmakingStats()
    }

    const handleMatchmakingPlayerQueued = (data: any) => {
      addLog('info', `Player joined matchmaking queue: ${data.playerId}`)
      updateMatchmakingStats()
    }

    const handleMatchmakingMatchCreated = (data: any) => {
      addLog('success', `Match created: ${data.match.matchId} with ${data.match.players.length} players`)
      updateMatchmakingStats()
    }

    const handleMatchmakingPerformanceUpdated = (data: any) => {
      addLog('debug', `Player performance updated: ${data.playerId} (${data.newSkillRating})`)
      updateMatchmakingStats()
    }

    const updateMatchmakingStats = () => {
      setMatchmakingStats(webRTCSystem.getMatchmakingStats())
      setAllPlayerProfiles(webRTCSystem.getAllPlayerProfiles())
      setMatchmakingQueue(webRTCSystem.getMatchmakingQueue())
      setActiveMatches(webRTCSystem.getActiveMatches())
      setMatchHistory(webRTCSystem.getMatchHistory())
    }

    // State Sync System event handlers
    const handleStateSyncGameStateCreated = (data: any) => {
      addLog('info', `Game state created: ${data.gameId}`)
      updateStateSyncStats()
    }

    const handleStateSyncPlayerActionAdded = (data: any) => {
      addLog('debug', `Player action added: ${data.playerId} - ${data.action.actionType}`)
      updateStateSyncStats()
    }

    const handleStateSyncPetBehaviorAdded = (data: any) => {
      addLog('debug', `Pet behavior added: ${data.petId} - ${data.behavior.behaviorType}`)
      updateStateSyncStats()
    }

    const handleStateSyncStateSynchronized = (data: any) => {
      addLog('debug', `State synchronized: ${data.gameId}`)
      updateStateSyncStats()
    }

    const handleStateSyncConflictResolved = (data: any) => {
      addLog('info', `Conflict resolved: ${data.conflictId}`)
      updateStateSyncStats()
    }

    const updateStateSyncStats = () => {
      setStateSyncStats(webRTCSystem.getStateSyncStats())
      setAllGameStates(webRTCSystem.getAllGameStates())
      setStateConflicts(webRTCSystem.getStateConflicts())
      setPendingActions(webRTCSystem.getPendingActions('player_001'))
      setPendingBehaviors(webRTCSystem.getPendingBehaviors('pet_001'))
    }

    // Latency Compensation System event handlers
    const handleLatencyCompensationLatencyMeasured = (data: any) => {
      addLog('debug', `Latency measured: ${data.measurement.oneWayLatency.toFixed(1)}ms (${data.measurement.quality})`)
      updateLatencyCompensationStats()
    }

    const handleLatencyCompensationPredictionGenerated = (data: any) => {
      addLog('debug', `Prediction generated for ${data.entityId}: ${data.prediction.confidence.toFixed(2)} confidence`)
      updateLatencyCompensationStats()
    }

    const handleLatencyCompensationLagCompensationApplied = (data: any) => {
      addLog('debug', `Lag compensation applied for ${data.playerId}: ${data.actionType}`)
      updateLatencyCompensationStats()
    }

    const handleLatencyCompensationRollbackApplied = (data: any) => {
      addLog('debug', `Rollback applied for ${data.entityId} to ${data.targetTimestamp}`)
      updateLatencyCompensationStats()
    }

    const handleLatencyCompensationQualityUpdated = (data: any) => {
      addLog('info', `Adaptive quality updated: ${data.qualityUpdate.networkQuality}`)
      updateLatencyCompensationStats()
    }

    const updateLatencyCompensationStats = () => {
      setLatencyCompensationStats(webRTCSystem.getLatencyCompensationStats())
      setCurrentLatency(webRTCSystem.getCurrentLatency())
      setLatencyMeasurements(webRTCSystem.getLatencyMeasurements())
      setPredictionStates(webRTCSystem.getPredictionStates('player_001'))
      setLagCompensationQueue(webRTCSystem.getLagCompensationQueue())
    }

    // Anti-Cheat System event handlers
    const handleAntiCheatMovementValidated = (data: any) => {
      addLog('debug', `Movement validated for ${data.playerId}: ${data.isValid ? 'Valid' : 'Invalid'}`)
      updateAntiCheatStats()
    }

    const handleAntiCheatActionValidated = (data: any) => {
      addLog('debug', `Action validated for ${data.playerId}: ${data.isValid ? 'Valid' : 'Invalid'}`)
      updateAntiCheatStats()
    }

    const handleAntiCheatCheatDetected = (data: any) => {
      addLog('warn', `Cheat detected: ${data.cheatDetection.cheatType} (${data.cheatDetection.severity}) for ${data.cheatDetection.playerId}`)
      setCheatDetections(prev => [data.cheatDetection, ...prev.slice(0, 9)]) // Keep last 10
      updateAntiCheatStats()
    }

    const handleAntiCheatPlayerKicked = (data: any) => {
      addLog('warn', `Player ${data.playerId} kicked: ${data.reason}`)
      updateAntiCheatStats()
    }

    const handleAntiCheatPlayerBanned = (data: any) => {
      addLog('error', `Player ${data.playerId} banned: ${data.reason}`)
      updateAntiCheatStats()
    }

    const updateAntiCheatStats = () => {
      setAntiCheatStats(webRTCSystem.getAntiCheatStats())
      setAllPlayerProfiles(webRTCSystem.getAllPlayerProfiles())
      setBannedPlayers(webRTCSystem.getAllPlayerProfiles().filter(p => p.isBanned))
    }

    // Fallback Handling Event Handlers
    const handleConnectionQualityMeasured = (data: any) => {
      addLog('info', `Connection quality: ${data.quality.level} (${data.quality.score}%)`)
      setConnectionQuality(data.quality)
      setNetworkMetrics(data.metrics)
      updateFallbackStats()
    }

    const handleFallbackModeChanged = (data: any) => {
      addLog('info', `Fallback mode changed: ${data.previousMode} → ${data.newMode}`)
      setCurrentFallbackMode(data.newMode)
      updateFallbackStats()
    }

    const handleConnectionLost = () => {
      addLog('warn', 'Connection lost - activating offline mode')
      updateFallbackStats()
    }

    const handleConnectionRestored = () => {
      addLog('info', 'Connection restored - measuring quality')
      updateFallbackStats()
    }

    const handleSyncRateAdjusted = (data: any) => {
      addLog('info', `Sync rate adjusted: ${data.previousRate} → ${data.newRate}`)
      setCurrentSyncRate(data.newRate)
      setTargetSyncRate(data.targetRate)
      updateFallbackStats()
    }

    const handleEmergencyModeActivated = () => {
      addLog('warn', 'Emergency mode activated - reducing sync rate')
      updateFallbackStats()
    }

    const handleEmergencyModeDeactivated = () => {
      addLog('info', 'Emergency mode deactivated - restoring sync rate')
      updateFallbackStats()
    }

    const handleFallbackModeTransition = (data: any) => {
      addLog('info', `Mode transition: ${data.transition.from} → ${data.transition.to} (${data.transition.reason})`)
      setCurrentMode(data.transition.to)
      setPreviousMode(data.transition.from)
      setModeHistory(webRTCSystem.getModeHistory())
      updateFallbackStats()
    }

    const handleOfflineModeActivated = () => {
      addLog('warn', 'Offline mode activated - disabling network features')
      updateFallbackStats()
    }

    const handleCriticalModeActivated = () => {
      addLog('warn', 'Critical mode activated - enabling emergency features')
      updateFallbackStats()
    }

    const handleNormalModeActivated = () => {
      addLog('info', 'Normal mode activated - enabling all features')
      updateFallbackStats()
    }

    const updateFallbackStats = () => {
      setConnectionQuality(webRTCSystem.getCurrentConnectionQuality())
      setNetworkMetrics(webRTCSystem.getNetworkMetrics())
      setCurrentFallbackMode(webRTCSystem.getCurrentFallbackMode())
      setAllFallbackModes(webRTCSystem.getAllFallbackModes())
      setConnectionQualityHistory(webRTCSystem.getConnectionQualityHistory())
      setConnectionQualityStats(webRTCSystem.getConnectionQualityStats())
      setCurrentSyncRate(webRTCSystem.getCurrentSyncRate())
      setTargetSyncRate(webRTCSystem.getTargetSyncRate())
      setSyncState(webRTCSystem.getSyncState())
      setSyncMetrics(webRTCSystem.getSyncMetrics())
      setRateHistory(webRTCSystem.getRateHistory())
      setPerformanceHistory(webRTCSystem.getPerformanceHistory())
      setCurrentMode(webRTCSystem.getCurrentMode())
      setPreviousMode(webRTCSystem.getPreviousMode())
      setModeHistory(webRTCSystem.getModeHistory())
      setFallbackStats(webRTCSystem.getFallbackStats())
      setModeDistribution(webRTCSystem.getModeDistribution())
      setFallbackConfig(webRTCSystem.getFallbackConfig())
      setManualOverrides(webRTCSystem.getManualOverrides())
      setIsRecovering(webRTCSystem.isRecoveryInProgress())
      setRecoveryAttempts(webRTCSystem.getRecoveryAttempts())
    }

    // Register event listeners
    eventManager.on('pwa-webrtc:session:connected', handleConnectionChange)
    eventManager.on('pwa-webrtc:session:disconnected', handleConnectionChange)
    eventManager.on('pwa-webrtc:peer:connected', handlePlayerConnected)
    eventManager.on('pwa-webrtc:peer:disconnected', handlePlayerDisconnected)
    eventManager.on('pwa-webrtc:chat:message', handleChatMessage)
    eventManager.on('pwa-webrtc:player:action', handlePlayerAction)
    eventManager.on('pwa-webrtc:player:state-updated', handlePlayerStateUpdate)
    eventManager.on('pwa-webrtc:fallback:activated', handleFallbackActivated)
    eventManager.on('pwa-webrtc:fallback:deactivated', handleFallbackDeactivated)
    eventManager.on('pwa-webrtc:room-created', handleRoomCreated)
    eventManager.on('pwa-webrtc:player-joined-room', handlePlayerJoinedRoom)
    eventManager.on('pwa-webrtc:player-left-room', handlePlayerLeftRoom)
    eventManager.on('pwa-webrtc:room-started', handleRoomStarted)
    eventManager.on('pwa-webrtc:room-completed', handleRoomCompleted)
    eventManager.on('pwa-webrtc:positions-synced', handlePositionsSynced)
    eventManager.on('pwa-webrtc:positions-received', handlePositionsReceived)
    eventManager.on('pwa-webrtc:player-position-updated', handlePlayerPositionUpdated)
    eventManager.on('pwa-webrtc:pet-position-updated', handlePetPositionUpdated)
    eventManager.on('pwa-webrtc:position-corrected', handlePositionCorrected)
    eventManager.on('pwa-webrtc:chat-message-sent', handleChatMessageSent)
    eventManager.on('pwa-webrtc:chat-message-received', handleChatMessageReceived)
    eventManager.on('pwa-webrtc:chat-channel-created', handleChatChannelCreated)
    eventManager.on('pwa-webrtc:chat-reaction-added', handleChatReactionAdded)
    eventManager.on('pwa-webrtc:matchmaking-profile-created', handleMatchmakingProfileCreated)
    eventManager.on('pwa-webrtc:matchmaking-player-queued', handleMatchmakingPlayerQueued)
    eventManager.on('pwa-webrtc:matchmaking-match-created', handleMatchmakingMatchCreated)
    eventManager.on('pwa-webrtc:matchmaking-performance-updated', handleMatchmakingPerformanceUpdated)
    eventManager.on('pwa-webrtc:state-sync-game-state-created', handleStateSyncGameStateCreated)
    eventManager.on('pwa-webrtc:state-sync-player-action-added', handleStateSyncPlayerActionAdded)
    eventManager.on('pwa-webrtc:state-sync-pet-behavior-added', handleStateSyncPetBehaviorAdded)
    eventManager.on('pwa-webrtc:state-sync-state-synchronized', handleStateSyncStateSynchronized)
    eventManager.on('pwa-webrtc:state-sync-conflict-resolved', handleStateSyncConflictResolved)
    eventManager.on('pwa-webrtc:latency-compensation-latency-measured', handleLatencyCompensationLatencyMeasured)
    eventManager.on('pwa-webrtc:latency-compensation-prediction-generated', handleLatencyCompensationPredictionGenerated)
    eventManager.on('pwa-webrtc:latency-compensation-lag-compensation-applied', handleLatencyCompensationLagCompensationApplied)
    eventManager.on('pwa-webrtc:latency-compensation-rollback-applied', handleLatencyCompensationRollbackApplied)
    eventManager.on('pwa-webrtc:latency-compensation-quality-updated', handleLatencyCompensationQualityUpdated)
    eventManager.on('pwa-webrtc:anti-cheat-movement-validated', handleAntiCheatMovementValidated)
    eventManager.on('pwa-webrtc:anti-cheat-action-validated', handleAntiCheatActionValidated)
    eventManager.on('pwa-webrtc:anti-cheat-cheat-detected', handleAntiCheatCheatDetected)
    eventManager.on('pwa-webrtc:anti-cheat-player-kicked', handleAntiCheatPlayerKicked)
    eventManager.on('pwa-webrtc:anti-cheat-player-banned', handleAntiCheatPlayerBanned)

    // Fallback Handling Event Listeners
    eventManager.on('pwa-webrtc:connection-quality-measured', handleConnectionQualityMeasured)
    eventManager.on('pwa-webrtc:fallback-mode-changed', handleFallbackModeChanged)
    eventManager.on('pwa-webrtc:connection-lost', handleConnectionLost)
    eventManager.on('pwa-webrtc:connection-restored', handleConnectionRestored)
    eventManager.on('pwa-webrtc:sync-rate-adjusted', handleSyncRateAdjusted)
    eventManager.on('pwa-webrtc:emergency-mode-activated', handleEmergencyModeActivated)
    eventManager.on('pwa-webrtc:emergency-mode-deactivated', handleEmergencyModeDeactivated)
    eventManager.on('pwa-webrtc:fallback-mode-transition', handleFallbackModeTransition)
    eventManager.on('pwa-webrtc:offline-mode-activated', handleOfflineModeActivated)
    eventManager.on('pwa-webrtc:critical-mode-activated', handleCriticalModeActivated)
    eventManager.on('pwa-webrtc:normal-mode-activated', handleNormalModeActivated)

    // Update stats periodically
    const statsInterval = setInterval(() => {
      setConnectionStats(webRTCSystem.getConnectionStats())
      setFallbackStats(webRTCSystem.getFallbackStats())
      setIsFallbackMode(webRTCSystem.isFallbackMode())
      setServerRelayInfo(webRTCSystem.getServerRelayInfo())
      updateRoomStats()
      updatePositionStats()
      updateChatStats()
      updateMatchmakingStats()
      updateStateSyncStats()
      updateLatencyCompensationStats()
      updateAntiCheatStats()
      updateFallbackStats()
    }, 1000)

    // Cleanup
    return () => {
      eventManager.off('pwa-webrtc:session:connected', handleConnectionChange)
      eventManager.off('pwa-webrtc:session:disconnected', handleConnectionChange)
      eventManager.off('pwa-webrtc:peer:connected', handlePlayerConnected)
      eventManager.off('pwa-webrtc:peer:disconnected', handlePlayerDisconnected)
      eventManager.off('pwa-webrtc:chat:message', handleChatMessage)
      eventManager.off('pwa-webrtc:player:action', handlePlayerAction)
      eventManager.off('pwa-webrtc:player:state-updated', handlePlayerStateUpdate)
      eventManager.off('pwa-webrtc:fallback:activated', handleFallbackActivated)
      eventManager.off('pwa-webrtc:fallback:deactivated', handleFallbackDeactivated)
      eventManager.off('pwa-webrtc:room-created', handleRoomCreated)
      eventManager.off('pwa-webrtc:player-joined-room', handlePlayerJoinedRoom)
      eventManager.off('pwa-webrtc:player-left-room', handlePlayerLeftRoom)
      eventManager.off('pwa-webrtc:room-started', handleRoomStarted)
      eventManager.off('pwa-webrtc:room-completed', handleRoomCompleted)
      eventManager.off('pwa-webrtc:positions-synced', handlePositionsSynced)
      eventManager.off('pwa-webrtc:positions-received', handlePositionsReceived)
      eventManager.off('pwa-webrtc:player-position-updated', handlePlayerPositionUpdated)
      eventManager.off('pwa-webrtc:pet-position-updated', handlePetPositionUpdated)
      eventManager.off('pwa-webrtc:position-corrected', handlePositionCorrected)
      eventManager.off('pwa-webrtc:chat-message-sent', handleChatMessageSent)
      eventManager.off('pwa-webrtc:chat-message-received', handleChatMessageReceived)
      eventManager.off('pwa-webrtc:chat-channel-created', handleChatChannelCreated)
      eventManager.off('pwa-webrtc:chat-reaction-added', handleChatReactionAdded)
      eventManager.off('pwa-webrtc:matchmaking-profile-created', handleMatchmakingProfileCreated)
      eventManager.off('pwa-webrtc:matchmaking-player-queued', handleMatchmakingPlayerQueued)
      eventManager.off('pwa-webrtc:matchmaking-match-created', handleMatchmakingMatchCreated)
      eventManager.off('pwa-webrtc:matchmaking-performance-updated', handleMatchmakingPerformanceUpdated)
      eventManager.off('pwa-webrtc:state-sync-game-state-created', handleStateSyncGameStateCreated)
      eventManager.off('pwa-webrtc:state-sync-player-action-added', handleStateSyncPlayerActionAdded)
      eventManager.off('pwa-webrtc:state-sync-pet-behavior-added', handleStateSyncPetBehaviorAdded)
      eventManager.off('pwa-webrtc:state-sync-state-synchronized', handleStateSyncStateSynchronized)
      eventManager.off('pwa-webrtc:state-sync-conflict-resolved', handleStateSyncConflictResolved)
      eventManager.off('pwa-webrtc:latency-compensation-latency-measured', handleLatencyCompensationLatencyMeasured)
      eventManager.off('pwa-webrtc:latency-compensation-prediction-generated', handleLatencyCompensationPredictionGenerated)
      eventManager.off('pwa-webrtc:latency-compensation-lag-compensation-applied', handleLatencyCompensationLagCompensationApplied)
      eventManager.off('pwa-webrtc:latency-compensation-rollback-applied', handleLatencyCompensationRollbackApplied)
      eventManager.off('pwa-webrtc:latency-compensation-quality-updated', handleLatencyCompensationQualityUpdated)
      eventManager.off('pwa-webrtc:anti-cheat-movement-validated', handleAntiCheatMovementValidated)
      eventManager.off('pwa-webrtc:anti-cheat-action-validated', handleAntiCheatActionValidated)
      eventManager.off('pwa-webrtc:anti-cheat-cheat-detected', handleAntiCheatCheatDetected)
      eventManager.off('pwa-webrtc:anti-cheat-player-kicked', handleAntiCheatPlayerKicked)
      eventManager.off('pwa-webrtc:anti-cheat-player-banned', handleAntiCheatPlayerBanned)
      
      // Fallback Handling Event Cleanup
      eventManager.off('pwa-webrtc:connection-quality-measured', handleConnectionQualityMeasured)
      eventManager.off('pwa-webrtc:fallback-mode-changed', handleFallbackModeChanged)
      eventManager.off('pwa-webrtc:connection-lost', handleConnectionLost)
      eventManager.off('pwa-webrtc:connection-restored', handleConnectionRestored)
      eventManager.off('pwa-webrtc:sync-rate-adjusted', handleSyncRateAdjusted)
      eventManager.off('pwa-webrtc:emergency-mode-activated', handleEmergencyModeActivated)
      eventManager.off('pwa-webrtc:emergency-mode-deactivated', handleEmergencyModeDeactivated)
      eventManager.off('pwa-webrtc:fallback-mode-transition', handleFallbackModeTransition)
      eventManager.off('pwa-webrtc:offline-mode-activated', handleOfflineModeActivated)
      eventManager.off('pwa-webrtc:critical-mode-activated', handleCriticalModeActivated)
      eventManager.off('pwa-webrtc:normal-mode-activated', handleNormalModeActivated)
      clearInterval(statsInterval)
    }
  }, [eventManager, webRTCSystem])

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  const addLog = (type: string, message: string) => {
    setLogs(prev => [...prev, {
      type,
      message,
      timestamp: Date.now()
    }])
  }

  const updateActivePlayers = () => {
    setActivePlayers(webRTCSystem.getAllPlayers())
  }

  const handleCreateSession = async () => {
    try {
      const newSessionId = await webRTCSystem.createGameSession({
        maxPlayers: 8,
        gameMode: 'cooperative',
        enableVoice: true,
        enableVideo: false
      })
      setSessionId(newSessionId)
      addLog('success', `Created session: ${newSessionId}`)
    } catch (error) {
      addLog('error', `Failed to create session: ${error}`)
    }
  }

  const handleJoinSession = async () => {
    if (!sessionId.trim()) {
      addLog('error', 'Please enter a session ID')
      return
    }

    try {
      const success = await webRTCSystem.joinGameSession(sessionId, playerName)
      if (success) {
        addLog('success', `Joined session: ${sessionId}`)
      } else {
        addLog('error', 'Failed to join session')
      }
    } catch (error) {
      addLog('error', `Failed to join session: ${error}`)
    }
  }

  const handleDisconnect = () => {
    webRTCSystem.disconnect()
    setIsConnected(false)
    setActivePlayers([])
    addLog('info', 'Disconnected from session')
  }


  // Room Management Functions
  const handleCreateRoom = () => {
    try {
      const roomId = webRTCSystem.createRoom({
        questId: newRoomQuestId,
        questName: newRoomQuestName,
        questType: 'story',
        difficulty: 'normal',
        maxPlayers: newRoomMaxPlayers,
        minPlayers: 1,
        objectives: [
          {
            id: 'obj_001',
            type: 'kill',
            description: 'Defeat the dragon',
            target: { enemyId: 'dragon_001' },
            progress: 0,
            maxProgress: 1,
            completed: false,
            optional: false
          }
        ],
        rewards: [
          {
            id: 'reward_001',
            type: 'xp',
            amount: 1000
          },
          {
            id: 'reward_002',
            type: 'coins',
            amount: 500
          }
        ],
        worldState: {},
        settings: {
          allowSpectators: true,
          enablePvP: false,
          enableFriendlyFire: false,
          respawnEnabled: true,
          respawnTime: 5000,
          difficultyScaling: true,
          timeLimit: 1800000,
          maxDeaths: 3
        }
      })
      addLog('success', `Room created: ${roomId}`)
    } catch (error) {
      addLog('error', `Failed to create room: ${error}`)
    }
  }

  const handleJoinRoom = () => {
    if (!joinRoomId.trim()) {
      addLog('error', 'Please enter a room ID')
      return
    }

    try {
      const success = webRTCSystem.joinRoom(joinRoomId, {
        playerId: 'player_001',
        playerName: playerName,
        playerLevel: 10,
        playerClass: 'Warrior',
        connectionId: 'conn_001',
        stats: {
          health: 100,
          maxHealth: 100,
          energy: 50,
          maxEnergy: 50,
          experience: 1000,
          level: 10,
          kills: 0,
          deaths: 0,
          assists: 0
        }
      })
      if (success) {
        addLog('success', `Joined room: ${joinRoomId}`)
        setJoinRoomId('')
      } else {
        addLog('error', 'Failed to join room')
      }
    } catch (error) {
      addLog('error', `Failed to join room: ${error}`)
    }
  }

  const handleLeaveRoom = () => {
    if (playerRoom) {
      try {
        const success = webRTCSystem.leaveRoom(playerRoom, 'player_001')
        if (success) {
          addLog('success', `Left room: ${playerRoom}`)
          setPlayerRoom(undefined)
          setCurrentRoom(null)
        } else {
          addLog('error', 'Failed to leave room')
        }
      } catch (error) {
        addLog('error', `Failed to leave room: ${error}`)
      }
    }
  }

  const handleStartRoom = () => {
    if (currentRoom) {
      try {
        const success = webRTCSystem.startRoom(currentRoom.roomId, 'player_001')
        if (success) {
          addLog('success', `Started room: ${currentRoom.roomId}`)
        } else {
          addLog('error', 'Failed to start room')
        }
      } catch (error) {
        addLog('error', `Failed to start room: ${error}`)
      }
    }
  }

  const handleSetReady = (ready: boolean) => {
    if (playerRoom) {
      try {
        const success = webRTCSystem.setPlayerReady(playerRoom, 'player_001', ready)
        if (success) {
          addLog('success', `Set ready status: ${ready}`)
        } else {
          addLog('error', 'Failed to set ready status')
        }
      } catch (error) {
        addLog('error', `Failed to set ready status: ${error}`)
      }
    }
  }

  const handleCompleteRoom = (success: boolean) => {
    if (currentRoom) {
      try {
        const completed = webRTCSystem.completeRoom(currentRoom.roomId, success)
        if (completed) {
          addLog('success', `Room completed: ${success ? 'Success' : 'Failed'}`)
        } else {
          addLog('error', 'Failed to complete room')
        }
      } catch (error) {
        addLog('error', `Failed to complete room: ${error}`)
      }
    }
  }

  // Position Sync Functions
  const handleUpdatePlayerPosition = () => {
    try {
      webRTCSystem.updatePlayerPosition(
        'player_001',
        demoPlayerPosition,
        { x: 0, y: 0, z: 0 }, // rotation
        { x: 0, y: 0, z: 0 }, // velocity
        'walking'
      )
      addLog('info', `Updated player position: (${demoPlayerPosition.x}, ${demoPlayerPosition.y}, ${demoPlayerPosition.z})`)
    } catch (error) {
      addLog('error', `Failed to update player position: ${error}`)
    }
  }

  const handleUpdatePetPosition = () => {
    try {
      webRTCSystem.updatePetPosition(
        'pet_001',
        'player_001',
        demoPetPosition,
        { x: 0, y: 0, z: 0 }, // rotation
        { x: 0, y: 0, z: 0 }, // velocity
        'running',
        'following'
      )
      addLog('info', `Updated pet position: (${demoPetPosition.x}, ${demoPetPosition.y}, ${demoPetPosition.z})`)
    } catch (error) {
      addLog('error', `Failed to update pet position: ${error}`)
    }
  }

  const handleSyncPositions = () => {
    try {
      webRTCSystem.syncPositions()
      addLog('info', 'Manual position sync triggered')
    } catch (error) {
      addLog('error', `Failed to sync positions: ${error}`)
    }
  }

  const handleInterpolatePosition = () => {
    try {
      const targetPosition = {
        x: Math.random() * 100,
        y: Math.random() * 100,
        z: Math.random() * 100
      }
      webRTCSystem.interpolatePosition('player_001', targetPosition, 1000)
      addLog('info', `Started interpolation to: (${targetPosition.x.toFixed(2)}, ${targetPosition.y.toFixed(2)}, ${targetPosition.z.toFixed(2)})`)
    } catch (error) {
      addLog('error', `Failed to interpolate position: ${error}`)
    }
  }

  const handlePredictPosition = () => {
    try {
      const currentPos = { x: 50, y: 50, z: 50 }
      const velocity = { x: 10, y: 5, z: 0 }
      const predicted = webRTCSystem.predictPosition('player_001', currentPos, velocity)
      addLog('info', `Predicted position: (${predicted.x.toFixed(2)}, ${predicted.y.toFixed(2)}, ${predicted.z.toFixed(2)})`)
    } catch (error) {
      addLog('error', `Failed to predict position: ${error}`)
    }
  }

  // Chat System Functions
  const handleSendChat = async () => {
    if (chatInput.trim()) {
      try {
        const success = await webRTCSystem.sendChatMessage(chatInput, selectedChannel as any)
        if (success) {
          addLog('info', `Chat message sent: ${chatInput}`)
          setChatInput('')
        } else {
          addLog('error', 'Failed to send chat message')
        }
      } catch (error) {
        addLog('error', `Failed to send chat message: ${error}`)
      }
    }
  }

  const handleCreateChatChannel = () => {
    try {
      const channelId = `channel_${Date.now()}`
      const success = webRTCSystem.createChatChannel(
        channelId,
        'Test Channel',
        'room',
        {
          allowAIResponses: true,
          allowReactions: true,
          allowEditing: true,
          allowDeletion: true,
          moderationLevel: 'medium',
          maxParticipants: 8,
          isPrivate: false,
          requireApproval: false
        }
      )
      if (success) {
        addLog('success', `Chat channel created: ${channelId}`)
      } else {
        addLog('error', 'Failed to create chat channel')
      }
    } catch (error) {
      addLog('error', `Failed to create chat channel: ${error}`)
    }
  }

  const handleJoinChatChannel = (channelId: string) => {
    try {
      const success = webRTCSystem.joinChatChannel(channelId, 'player_001')
      if (success) {
        addLog('success', `Joined chat channel: ${channelId}`)
        setSelectedChannel(channelId)
      } else {
        addLog('error', 'Failed to join chat channel')
      }
    } catch (error) {
      addLog('error', `Failed to join chat channel: ${error}`)
    }
  }

  const handleAddReaction = (messageId: string, emoji: string) => {
    try {
      const success = webRTCSystem.addChatReaction(messageId, 'player_001', emoji)
      if (success) {
        addLog('info', `Added reaction: ${emoji}`)
      } else {
        addLog('error', 'Failed to add reaction')
      }
    } catch (error) {
      addLog('error', `Failed to add reaction: ${error}`)
    }
  }

  // Matchmaking Functions
  const handleCreatePlayerProfile = () => {
    try {
      const profile = webRTCSystem.createPlayerProfile('player_001', 'Demo Player', 1200)
      addLog('success', `Player profile created: ${profile.playerName} (Skill: ${profile.skillRating})`)
    } catch (error) {
      addLog('error', `Failed to create player profile: ${error}`)
    }
  }

  const handleJoinMatchmakingQueue = () => {
    try {
      const success = webRTCSystem.joinMatchmakingQueue('player_001', matchmakingPreferences)
      if (success) {
        addLog('success', 'Joined matchmaking queue')
      } else {
        addLog('error', 'Failed to join matchmaking queue')
      }
    } catch (error) {
      addLog('error', `Failed to join matchmaking queue: ${error}`)
    }
  }

  const handleLeaveMatchmakingQueue = () => {
    try {
      const success = webRTCSystem.leaveMatchmakingQueue('player_001')
      if (success) {
        addLog('info', 'Left matchmaking queue')
      } else {
        addLog('error', 'Failed to leave matchmaking queue')
      }
    } catch (error) {
      addLog('error', `Failed to leave matchmaking queue: ${error}`)
    }
  }

  const handleUpdatePerformance = () => {
    try {
      const performance = {
        timestamp: Date.now(),
        questId: 'quest_001',
        score: Math.floor(Math.random() * 100),
        completionTime: 300000,
        objectivesCompleted: Math.floor(Math.random() * 5) + 1,
        totalObjectives: 5,
        deaths: Math.floor(Math.random() * 3),
        assists: Math.floor(Math.random() * 5),
        kills: Math.floor(Math.random() * 8),
        skillRatingChange: 0
      }
      webRTCSystem.updatePlayerPerformance('player_001', performance)
      addLog('info', `Updated performance: Score ${performance.score}, Deaths ${performance.deaths}`)
    } catch (error) {
      addLog('error', `Failed to update performance: ${error}`)
    }
  }

  const handleUpdateBehaviorMetrics = () => {
    try {
      const metrics = {
        aggression: Math.random(),
        cooperation: Math.random(),
        strategy: Math.random(),
        adaptability: Math.random(),
        communication: Math.random(),
        leadership: Math.random()
      }
      webRTCSystem.updateBehaviorMetrics('player_001', metrics)
      addLog('info', `Updated behavior metrics: Aggression ${metrics.aggression.toFixed(2)}`)
    } catch (error) {
      addLog('error', `Failed to update behavior metrics: ${error}`)
    }
  }

  // State Sync Functions
  const handleCreateGameState = () => {
    try {
      const gameState = webRTCSystem.createGameState(currentGameId)
      addLog('success', `Game state created: ${gameState.gameId} (v${gameState.version})`)
    } catch (error) {
      addLog('error', `Failed to create game state: ${error}`)
    }
  }

  const handleAddPlayerAction = () => {
    try {
      const actionTypes = ['move', 'attack', 'interact', 'use_item', 'cast_spell', 'emote']
      const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)]
      
      const action = {
        playerId: 'player_001',
        actionType: actionType,
        actionData: { value: Math.random() },
        timestamp: Date.now(),
        sequenceNumber: Math.floor(Math.random() * 1000),
        priority: Math.floor(Math.random() * 10),
        position: {
          x: Math.random() * 100,
          y: Math.random() * 100,
          z: Math.random() * 100
        },
        direction: {
          x: Math.random() * 2 - 1,
          y: Math.random() * 2 - 1,
          z: Math.random() * 2 - 1
        }
      }
      
      const success = webRTCSystem.addPlayerAction('player_001', action)
      if (success) {
        addLog('info', `Player action added: ${actionType}`)
      } else {
        addLog('error', 'Failed to add player action')
      }
    } catch (error) {
      addLog('error', `Failed to add player action: ${error}`)
    }
  }

  const handleAddPetBehavior = () => {
    try {
      const behaviorTypes = ['idle', 'follow', 'attack', 'defend', 'explore', 'interact']
      const behaviorType = behaviorTypes[Math.floor(Math.random() * behaviorTypes.length)]
      
      const behavior = {
        petId: 'pet_001',
        ownerId: 'player_001',
        behaviorType: behaviorType,
        behaviorData: { value: Math.random() },
        timestamp: Date.now(),
        sequenceNumber: Math.floor(Math.random() * 1000),
        priority: Math.floor(Math.random() * 10),
        position: {
          x: Math.random() * 100,
          y: Math.random() * 100,
          z: Math.random() * 100
        },
        animation: 'walking',
        mood: 'happy'
      }
      
      const success = webRTCSystem.addPetBehavior('pet_001', behavior)
      if (success) {
        addLog('info', `Pet behavior added: ${behaviorType}`)
      } else {
        addLog('error', 'Failed to add pet behavior')
      }
    } catch (error) {
      addLog('error', `Failed to add pet behavior: ${error}`)
    }
  }

  const handleUpdatePlayerState = () => {
    try {
      const playerState = {
        playerId: 'player_001',
        position: {
          x: Math.random() * 100,
          y: Math.random() * 100,
          z: Math.random() * 100
        },
        rotation: {
          x: Math.random() * 360,
          y: Math.random() * 360,
          z: Math.random() * 360
        },
        health: Math.floor(Math.random() * 100),
        mana: Math.floor(Math.random() * 100),
        stamina: Math.floor(Math.random() * 100),
        status: 'alive',
        inventory: [],
        equipment: {},
        skills: {},
        lastAction: null,
        animationState: 'idle',
        movementState: 'idle'
      }
      
      const success = webRTCSystem.updatePlayerState(currentGameId, 'player_001', playerState)
      if (success) {
        addLog('info', `Player state updated: Health ${playerState.health}`)
      } else {
        addLog('error', 'Failed to update player state')
      }
    } catch (error) {
      addLog('error', `Failed to update player state: ${error}`)
    }
  }

  const handleUpdatePetState = () => {
    try {
      const petState = {
        petId: 'pet_001',
        ownerId: 'player_001',
        position: {
          x: Math.random() * 100,
          y: Math.random() * 100,
          z: Math.random() * 100
        },
        rotation: {
          x: Math.random() * 360,
          y: Math.random() * 360,
          z: Math.random() * 360
        },
        health: Math.floor(Math.random() * 100),
        energy: Math.floor(Math.random() * 100),
        mood: 'happy',
        behavior: 'idle',
        animationState: 'idle',
        lastBehavior: null,
        stats: {},
        abilities: []
      }
      
      const success = webRTCSystem.updatePetState(currentGameId, 'pet_001', petState)
      if (success) {
        addLog('info', `Pet state updated: Health ${petState.health}`)
      } else {
        addLog('error', 'Failed to update pet state')
      }
    } catch (error) {
      addLog('error', `Failed to update pet state: ${error}`)
    }
  }

  const handleSynchronizeState = () => {
    try {
      const success = webRTCSystem.synchronizeState(currentGameId)
      if (success) {
        addLog('success', `State synchronized: ${currentGameId}`)
      } else {
        addLog('error', 'Failed to synchronize state')
      }
    } catch (error) {
      addLog('error', `Failed to synchronize state: ${error}`)
    }
  }

  // Latency Compensation Functions
  const handleMeasureLatency = async () => {
    try {
      const measurement = await webRTCSystem.measureLatency()
      addLog('info', `Latency measured: ${measurement.oneWayLatency.toFixed(1)}ms (${measurement.quality})`)
    } catch (error) {
      addLog('error', `Failed to measure latency: ${error}`)
    }
  }

  const handlePredictEntityState = () => {
    try {
      const currentState = {
        position: { x: Math.random() * 100, y: Math.random() * 100, z: Math.random() * 100 },
        velocity: { x: Math.random() * 10, y: Math.random() * 10, z: Math.random() * 10 },
        rotation: { x: Math.random() * 360, y: Math.random() * 360, z: Math.random() * 360 }
      }
      
      const prediction = webRTCSystem.predictEntityState('player_001', 'player', currentState)
      if (prediction) {
        addLog('info', `Prediction generated: ${prediction.confidence.toFixed(2)} confidence`)
      } else {
        addLog('error', 'Failed to generate prediction')
      }
    } catch (error) {
      addLog('error', `Failed to predict entity state: ${error}`)
    }
  }

  const handleApplyLagCompensation = () => {
    try {
      const actionTypes = ['move', 'attack', 'interact', 'use_item', 'cast_spell']
      const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)]
      
      const compensation = webRTCSystem.applyLagCompensation('player_001', actionType, { value: Math.random() })
      if (compensation) {
        addLog('info', `Lag compensation applied: ${actionType}`)
      } else {
        addLog('error', 'Failed to apply lag compensation')
      }
    } catch (error) {
      addLog('error', `Failed to apply lag compensation: ${error}`)
    }
  }

  const handleRollbackEntityState = () => {
    try {
      const targetTimestamp = Date.now() - 1000 // Rollback 1 second
      const success = webRTCSystem.rollbackEntityState('player_001', targetTimestamp)
      if (success) {
        addLog('info', `Rollback applied to ${targetTimestamp}`)
      } else {
        addLog('error', 'Failed to apply rollback')
      }
    } catch (error) {
      addLog('error', `Failed to rollback entity state: ${error}`)
    }
  }

  const handleInterpolateEntityState = () => {
    try {
      const fromState = {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 }
      }
      const toState = {
        position: { x: 100, y: 100, z: 100 },
        rotation: { x: 90, y: 90, z: 90 }
      }
      const progress = Math.random()
      
      const interpolated = webRTCSystem.interpolateEntityState('player_001', fromState, toState, progress)
      addLog('info', `Interpolation applied: ${progress.toFixed(2)} progress`)
    } catch (error) {
      addLog('error', `Failed to interpolate entity state: ${error}`)
    }
  }

  const handleExtrapolateEntityState = () => {
    try {
      const currentState = {
        position: { x: 50, y: 50, z: 50 },
        rotation: { x: 45, y: 45, z: 45 }
      }
      const velocity = { x: 10, y: 10, z: 10 }
      const timeDelta = Math.random() * 100
      
      const extrapolated = webRTCSystem.extrapolateEntityState('player_001', currentState, velocity, timeDelta)
      addLog('info', `Extrapolation applied: ${timeDelta.toFixed(2)}ms delta`)
    } catch (error) {
      addLog('error', `Failed to extrapolate entity state: ${error}`)
    }
  }

  // Anti-Cheat Functions
  const handleValidatePlayerMovement = () => {
    try {
      const movement = {
        playerId: testPlayerId,
        position: { x: Math.random() * 100, y: Math.random() * 100, z: Math.random() * 100 },
        velocity: { x: Math.random() * 20, y: Math.random() * 20, z: Math.random() * 20 },
        timestamp: Date.now(),
        sequenceNumber: Math.floor(Math.random() * 1000),
        isValid: true
      }
      
      const isValid = webRTCSystem.validatePlayerMovement(testPlayerId, movement)
      addLog(isValid ? 'success' : 'warn', `Movement validation: ${isValid ? 'Valid' : 'Invalid'}`)
    } catch (error) {
      addLog('error', `Failed to validate movement: ${error}`)
    }
  }

  const handleValidatePlayerAction = () => {
    try {
      const actionTypes = ['move', 'attack', 'interact', 'use_item', 'cast_spell']
      const actionType = actionTypes[Math.floor(Math.random() * actionTypes.length)]
      
      const action = {
        playerId: testPlayerId,
        actionType: actionType,
        actionData: { value: Math.random() },
        timestamp: Date.now(),
        position: { x: Math.random() * 100, y: Math.random() * 100, z: Math.random() * 100 },
        sequenceNumber: Math.floor(Math.random() * 1000),
        isValid: true
      }
      
      const isValid = webRTCSystem.validatePlayerAction(testPlayerId, action)
      addLog(isValid ? 'success' : 'warn', `Action validation: ${isValid ? 'Valid' : 'Invalid'}`)
    } catch (error) {
      addLog('error', `Failed to validate action: ${error}`)
    }
  }

  const handleDetectSpeedHack = () => {
    try {
      const movement = {
        playerId: testPlayerId,
        position: { x: Math.random() * 100, y: Math.random() * 100, z: Math.random() * 100 },
        velocity: { x: Math.random() * 50, y: Math.random() * 50, z: Math.random() * 50 }, // High speed
        timestamp: Date.now(),
        sequenceNumber: Math.floor(Math.random() * 1000),
        isValid: true
      }
      
      const isSpeedHack = webRTCSystem.detectSpeedHack(testPlayerId, movement)
      addLog(isSpeedHack ? 'warn' : 'info', `Speed hack detection: ${isSpeedHack ? 'Detected' : 'Not detected'}`)
    } catch (error) {
      addLog('error', `Failed to detect speed hack: ${error}`)
    }
  }

  const handleDetectTeleportation = () => {
    try {
      const movement = {
        playerId: testPlayerId,
        position: { x: Math.random() * 1000, y: Math.random() * 1000, z: Math.random() * 1000 }, // Far position
        velocity: { x: 0, y: 0, z: 0 },
        timestamp: Date.now(),
        sequenceNumber: Math.floor(Math.random() * 1000),
        isValid: true
      }
      
      const isTeleportation = webRTCSystem.detectTeleportation(testPlayerId, movement)
      addLog(isTeleportation ? 'warn' : 'info', `Teleportation detection: ${isTeleportation ? 'Detected' : 'Not detected'}`)
    } catch (error) {
      addLog('error', `Failed to detect teleportation: ${error}`)
    }
  }

  const handleDetectActionSpam = () => {
    try {
      const action = {
        playerId: testPlayerId,
        actionType: 'attack',
        actionData: { value: Math.random() },
        timestamp: Date.now(),
        position: { x: Math.random() * 100, y: Math.random() * 100, z: Math.random() * 100 },
        sequenceNumber: Math.floor(Math.random() * 1000),
        isValid: true
      }
      
      const isActionSpam = webRTCSystem.detectActionSpam(testPlayerId, action)
      addLog(isActionSpam ? 'warn' : 'info', `Action spam detection: ${isActionSpam ? 'Detected' : 'Not detected'}`)
    } catch (error) {
      addLog('error', `Failed to detect action spam: ${error}`)
    }
  }

  const handleBanPlayer = () => {
    try {
      const reason = 'Manual ban for testing'
      const duration = 3600000 // 1 hour
      webRTCSystem.banPlayer(testPlayerId, reason, duration)
      addLog('warn', `Player ${testPlayerId} banned: ${reason}`)
    } catch (error) {
      addLog('error', `Failed to ban player: ${error}`)
    }
  }

  const handleUnbanPlayer = () => {
    try {
      webRTCSystem.unbanPlayer(testPlayerId)
      addLog('info', `Player ${testPlayerId} unbanned`)
    } catch (error) {
      addLog('error', `Failed to unban player: ${error}`)
    }
  }

  const handlePlayerAction = (action: string) => {
    webRTCSystem.sendPlayerAction(action, {
      timestamp: Date.now(),
      playerId: webRTCSystem['localPlayerData'].id
    })
    addLog('info', `Sent action: ${action}`)
  }

  const formatLatency = (latency: number) => {
    return latency < 50 ? `${latency}ms` : `${latency}ms`
  }

  const getLatencyColor = (latency: number) => {
    if (latency < 50) return 'success'
    if (latency < 100) return 'warning'
    return 'danger'
  }

  return (
    <div className="webrtc-demo">
      <div className="demo-header">
        <h1>🌐 WebRTC Multiplayer Demo</h1>
        <p>Phase 5.1: Peer-to-Peer Low Latency Communication</p>
      </div>

      <div className="demo-grid">
        {/* Connection Panel */}
        <Card variant="elevated" className="connection-panel">
          <CardBody>
            <h3>🔗 Connection</h3>
            <div className="connection-status">
              <Badge variant={isConnected ? 'success' : 'danger'}>
                {isConnected ? 'Connected' : 'Disconnected'}
              </Badge>
              <Badge variant={isFallbackMode ? 'warning' : 'info'}>
                {isFallbackMode ? 'WebSocket Fallback' : 'WebRTC P2P'}
              </Badge>
              <Badge variant={isDeviceOffline ? 'danger' : 'success'}>
                {isDeviceOffline ? 'Offline' : 'Online'}
              </Badge>
              <span className="session-id">
                Session: {sessionId || 'None'}
              </span>
            </div>

            <div className="connection-controls">
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Player Name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  disabled={isConnected}
                />
                <input
                  type="text"
                  placeholder="Session ID (to join)"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  disabled={isConnected}
                />
              </div>

              <div className="button-group">
                <Button
                  variant="primary"
                  onClick={handleCreateSession}
                  disabled={isConnected}
                >
                  🎮 Create Session
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleJoinSession}
                  disabled={isConnected || !sessionId.trim()}
                >
                  🚪 Join Session
                </Button>
                <Button
                  variant="danger"
                  onClick={handleDisconnect}
                  disabled={!isConnected}
                >
                  ❌ Disconnect
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Stats Panel */}
        <Card variant="elevated" className="stats-panel">
          <CardBody>
            <h3>📊 Connection Stats</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Active Connections:</span>
                <span className="stat-value">{connectionStats.activeConnections}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Average Latency:</span>
                <Badge variant={getLatencyColor(connectionStats.averageLatency)}>
                  {formatLatency(connectionStats.averageLatency)}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Packets Sent:</span>
                <span className="stat-value">{connectionStats.packetsSent}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Packets Received:</span>
                <span className="stat-value">{connectionStats.packetsReceived}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Data Sent:</span>
                <span className="stat-value">{(connectionStats.bytesSent / 1024).toFixed(1)} KB</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Data Received:</span>
                <span className="stat-value">{(connectionStats.bytesReceived / 1024).toFixed(1)} KB</span>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Connection Manager Stats Panel */}
        <Card variant="elevated" className="connection-manager-stats-panel">
          <CardBody>
            <h3>🔗 Connection Manager</h3>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Connections:</span>
                <span className="stat-value">{connectionManagerStats.totalConnections}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Connections:</span>
                <Badge variant={connectionManagerStats.activeConnections > 0 ? 'success' : 'danger'}>
                  {connectionManagerStats.activeConnections}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Failed Connections:</span>
                <span className="stat-value">{connectionManagerStats.failedConnections}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Messages Sent:</span>
                <span className="stat-value">{connectionManagerStats.messagesSent}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Messages Received:</span>
                <span className="stat-value">{connectionManagerStats.messagesReceived}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Average Latency:</span>
                <Badge variant={connectionManagerStats.averageLatency < 100 ? 'success' : connectionManagerStats.averageLatency < 300 ? 'warning' : 'danger'}>
                  {connectionManagerStats.averageLatency}ms
                </Badge>
              </div>
            </div>
            
            {allConnections.length > 0 && (
              <div className="connections-list">
                <h4>🔌 Connections ({allConnections.length})</h4>
                <div className="connection-list">
                  {allConnections.map((connection, index) => (
                    <div key={connection.id} className="connection-item">
                      <div className="connection-info">
                        <span className="connection-id">{connection.id.substring(0, 8)}...</span>
                        <Badge variant={connection.status === 'connected' ? 'success' : connection.status === 'connecting' ? 'warning' : 'danger'}>
                          {connection.status}
                        </Badge>
                        {connection.isPrimary && (
                          <Badge variant="info" size="small">Primary</Badge>
                        )}
                      </div>
                      <div className="connection-stats">
                        <span className="connection-latency">{connection.latency}ms</span>
                        <span className="connection-messages">{connection.messageCount} msgs</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="connection-controls">
              <h4>🎮 Connection Controls</h4>
              <div className="control-buttons">
                <button 
                  onClick={() => webRTCSystem.connectToServer('ws://localhost:8080')}
                  className="connect-btn"
                >
                  Connect to Server
                </button>
                <button 
                  onClick={() => webRTCSystem.disconnectFromServer()}
                  className="disconnect-btn"
                >
                  Disconnect All
                </button>
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Room Management Panel */}
        <Card variant="elevated" className="room-management-panel">
          <CardBody>
            <h3>🏠 Room Management</h3>
            
            {/* Room Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Rooms:</span>
                <span className="stat-value">{roomStats.totalRooms}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Rooms:</span>
                <Badge variant={roomStats.activeRooms > 0 ? 'success' : 'danger'}>
                  {roomStats.activeRooms}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Completed Rooms:</span>
                <span className="stat-value">{roomStats.completedRooms}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Failed Rooms:</span>
                <span className="stat-value">{roomStats.failedRooms}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Total Players:</span>
                <span className="stat-value">{roomStats.totalPlayers}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Players/Room:</span>
                <span className="stat-value">{roomStats.averagePlayersPerRoom.toFixed(1)}</span>
              </div>
            </div>

            {/* Create Room */}
            <div className="room-controls">
              <h4>🎮 Create Room</h4>
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Quest ID"
                  value={newRoomQuestId}
                  onChange={(e) => setNewRoomQuestId(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Quest Name"
                  value={newRoomQuestName}
                  onChange={(e) => setNewRoomQuestName(e.target.value)}
                />
                <input
                  type="number"
                  placeholder="Max Players"
                  value={newRoomMaxPlayers}
                  onChange={(e) => setNewRoomMaxPlayers(parseInt(e.target.value) || 4)}
                  min="1"
                  max="8"
                />
              </div>
              <Button variant="primary" onClick={handleCreateRoom}>
                🏗️ Create Room
              </Button>
            </div>

            {/* Join Room */}
            <div className="room-controls">
              <h4>🚪 Join Room</h4>
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Room ID"
                  value={joinRoomId}
                  onChange={(e) => setJoinRoomId(e.target.value)}
                />
                <Button 
                  variant="secondary" 
                  onClick={handleJoinRoom}
                  disabled={!joinRoomId.trim()}
                >
                  🚪 Join Room
                </Button>
              </div>
            </div>

            {/* Current Room */}
            {playerRoom && (
              <div className="current-room">
                <h4>🎯 Current Room: {playerRoom}</h4>
                <div className="room-actions">
                  <Button variant="success" onClick={() => handleSetReady(true)}>
                    ✅ Ready
                  </Button>
                  <Button variant="warning" onClick={() => handleSetReady(false)}>
                    ⏸️ Not Ready
                  </Button>
                  <Button variant="primary" onClick={handleStartRoom}>
                    🚀 Start Room
                  </Button>
                  <Button variant="success" onClick={() => handleCompleteRoom(true)}>
                    🏆 Complete (Success)
                  </Button>
                  <Button variant="danger" onClick={() => handleCompleteRoom(false)}>
                    ❌ Complete (Fail)
                  </Button>
                  <Button variant="danger" onClick={handleLeaveRoom}>
                    🚪 Leave Room
                  </Button>
                </div>
              </div>
            )}

            {/* Active Rooms List */}
            {activeRooms.length > 0 && (
              <div className="active-rooms">
                <h4>🏠 Active Rooms ({activeRooms.length})</h4>
                <div className="rooms-list">
                  {activeRooms.map((room) => (
                    <div key={room.roomId} className="room-item">
                      <div className="room-info">
                        <span className="room-id">{room.roomId}</span>
                        <span className="room-name">{room.questInstance.questName}</span>
                        <Badge variant={room.questInstance.status === 'active' ? 'success' : 'warning'}>
                          {room.questInstance.status}
                        </Badge>
                        <span className="room-players">
                          {room.questInstance.currentPlayers}/{room.questInstance.maxPlayers}
                        </span>
                      </div>
                      <div className="room-actions">
                        <Button 
                          variant="secondary" 
                          size="small"
                          onClick={() => setJoinRoomId(room.roomId)}
                        >
                          Join
                        </Button>
                        <Button 
                          variant="info" 
                          size="small"
                          onClick={() => setCurrentRoom(room)}
                        >
                          View
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Position Sync Panel */}
        <Card variant="elevated" className="position-sync-panel">
          <CardBody>
            <h3>📍 Position Synchronization</h3>
            
            {/* Position Sync Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Syncs:</span>
                <span className="stat-value">{positionSyncStats.totalSyncs}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Successful Syncs:</span>
                <Badge variant={positionSyncStats.successfulSyncs > 0 ? 'success' : 'danger'}>
                  {positionSyncStats.successfulSyncs}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Failed Syncs:</span>
                <span className="stat-value">{positionSyncStats.failedSyncs}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Average Latency:</span>
                <Badge variant={positionSyncStats.averageLatency < 50 ? 'success' : positionSyncStats.averageLatency < 100 ? 'warning' : 'danger'}>
                  {positionSyncStats.averageLatency}ms
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Packets/Second:</span>
                <span className="stat-value">{positionSyncStats.packetsPerSecond.toFixed(1)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Interpolations:</span>
                <span className="stat-value">{positionSyncStats.interpolationCount}</span>
              </div>
            </div>

            {/* Player Position Controls */}
            <div className="position-controls">
              <h4>👤 Player Position</h4>
              <div className="input-group">
                <input
                  type="number"
                  placeholder="X"
                  value={demoPlayerPosition.x}
                  onChange={(e) => setDemoPlayerPosition(prev => ({ ...prev, x: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <input
                  type="number"
                  placeholder="Y"
                  value={demoPlayerPosition.y}
                  onChange={(e) => setDemoPlayerPosition(prev => ({ ...prev, y: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <input
                  type="number"
                  placeholder="Z"
                  value={demoPlayerPosition.z}
                  onChange={(e) => setDemoPlayerPosition(prev => ({ ...prev, z: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <Button variant="primary" onClick={handleUpdatePlayerPosition}>
                  📍 Update Player
                </Button>
              </div>
            </div>

            {/* Pet Position Controls */}
            <div className="position-controls">
              <h4>🐾 Pet Position</h4>
              <div className="input-group">
                <input
                  type="number"
                  placeholder="X"
                  value={demoPetPosition.x}
                  onChange={(e) => setDemoPetPosition(prev => ({ ...prev, x: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <input
                  type="number"
                  placeholder="Y"
                  value={demoPetPosition.y}
                  onChange={(e) => setDemoPetPosition(prev => ({ ...prev, y: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <input
                  type="number"
                  placeholder="Z"
                  value={demoPetPosition.z}
                  onChange={(e) => setDemoPetPosition(prev => ({ ...prev, z: parseFloat(e.target.value) || 0 }))}
                  step="0.1"
                />
                <Button variant="secondary" onClick={handleUpdatePetPosition}>
                  🐾 Update Pet
                </Button>
              </div>
            </div>

            {/* Sync Controls */}
            <div className="sync-controls">
              <h4>🔄 Sync Controls</h4>
              <div className="button-group">
                <Button variant="success" onClick={handleSyncPositions}>
                  🔄 Sync Positions
                </Button>
                <Button variant="info" onClick={handleInterpolatePosition}>
                  📐 Interpolate
                </Button>
                <Button variant="warning" onClick={handlePredictPosition}>
                  🔮 Predict
                </Button>
              </div>
            </div>

            {/* Current Positions */}
            {allPlayerPositions.size > 0 && (
              <div className="current-positions">
                <h4>📍 Current Player Positions ({allPlayerPositions.size})</h4>
                <div className="positions-list">
                  {Array.from(allPlayerPositions.entries()).map(([playerId, positionData]) => (
                    <div key={playerId} className="position-item">
                      <div className="position-info">
                        <span className="entity-id">{playerId}</span>
                        <span className="position-coords">
                          ({positionData.position.x.toFixed(2)}, {positionData.position.y.toFixed(2)}, {positionData.position.z.toFixed(2)})
                        </span>
                        <Badge variant={positionData.isMoving ? 'success' : 'secondary'}>
                          {positionData.isMoving ? 'Moving' : 'Idle'}
                        </Badge>
                        <span className="animation-state">{positionData.animationState}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Current Pet Positions */}
            {allPetPositions.size > 0 && (
              <div className="current-positions">
                <h4>🐾 Current Pet Positions ({allPetPositions.size})</h4>
                <div className="positions-list">
                  {Array.from(allPetPositions.entries()).map(([petId, positionData]) => (
                    <div key={petId} className="position-item">
                      <div className="position-info">
                        <span className="entity-id">{petId}</span>
                        <span className="position-coords">
                          ({positionData.position.x.toFixed(2)}, {positionData.position.y.toFixed(2)}, {positionData.position.z.toFixed(2)})
                        </span>
                        <Badge variant={positionData.isFollowing ? 'success' : 'warning'}>
                          {positionData.isFollowing ? 'Following' : 'Independent'}
                        </Badge>
                        <span className="animation-state">{positionData.animationState}</span>
                        <span className="behavior-state">{positionData.behaviorState}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Players Panel */}
        <Card variant="elevated" className="players-panel">
          <CardBody>
            <h3>👥 Active Players ({activePlayers.length})</h3>
            <div className="players-list">
              {activePlayers.length === 0 ? (
                <p className="no-players">No players connected</p>
              ) : (
                activePlayers.map((player, index) => (
                  <div key={player.id || index} className="player-item">
                    <div className="player-info">
                      <span className="player-name">{player.name}</span>
                      <span className="player-id">ID: {player.id}</span>
                    </div>
                    <div className="player-stats">
                      <Badge variant="info">HP: {player.health}</Badge>
                      <Badge variant="warning">Energy: {player.energy}</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardBody>
        </Card>

        {/* Actions Panel */}
        <Card variant="elevated" className="actions-panel">
          <CardBody>
            <h3>🎮 Player Actions</h3>
            <div className="action-buttons">
              <Button
                variant="primary"
                onClick={() => handlePlayerAction('move')}
                disabled={!isConnected}
              >
                🚶 Move
              </Button>
              <Button
                variant="secondary"
                onClick={() => handlePlayerAction('jump')}
                disabled={!isConnected}
              >
                🦘 Jump
              </Button>
              <Button
                variant="warning"
                onClick={() => handlePlayerAction('attack')}
                disabled={!isConnected}
              >
                ⚔️ Attack
              </Button>
              <Button
                variant="info"
                onClick={() => handlePlayerAction('interact')}
                disabled={!isConnected}
              >
                🤝 Interact
              </Button>
            </div>
          </CardBody>
        </Card>

        {/* Anti-Cheat Panel */}
        <Card variant="elevated" className="anti-cheat-panel">
          <CardBody>
            <h3>🛡️ Anti-Cheat System</h3>
            
            {/* Anti-Cheat Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Validations:</span>
                <span className="stat-value">{antiCheatStats.totalValidations}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Successful Validations:</span>
                <Badge variant={antiCheatStats.successfulValidations > 0 ? 'success' : 'danger'}>
                  {antiCheatStats.successfulValidations}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Failed Validations:</span>
                <Badge variant={antiCheatStats.failedValidations > 0 ? 'danger' : 'success'}>
                  {antiCheatStats.failedValidations}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Cheats Detected:</span>
                <Badge variant={antiCheatStats.cheatsDetected > 0 ? 'warning' : 'success'}>
                  {antiCheatStats.cheatsDetected}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Players Warned:</span>
                <span className="stat-value">{antiCheatStats.playersWarned}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Players Kicked:</span>
                <span className="stat-value">{antiCheatStats.playersKicked}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Players Banned:</span>
                <Badge variant={antiCheatStats.playersBanned > 0 ? 'danger' : 'success'}>
                  {antiCheatStats.playersBanned}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Validation Accuracy:</span>
                <span className="stat-value">{(antiCheatStats.validationAccuracy * 100).toFixed(1)}%</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">False Positive Rate:</span>
                <span className="stat-value">{(antiCheatStats.falsePositiveRate * 100).toFixed(1)}%</span>
              </div>
            </div>

            {/* Test Player Controls */}
            <div className="test-player-controls">
              <h4>🧪 Test Player Controls</h4>
              <div className="input-group">
                <input
                  type="text"
                  placeholder="Player ID"
                  value={testPlayerId}
                  onChange={(e) => setTestPlayerId(e.target.value)}
                />
                <Button variant="primary" onClick={handleValidatePlayerMovement}>
                  🏃 Validate Movement
                </Button>
                <Button variant="secondary" onClick={handleValidatePlayerAction}>
                  ⚔️ Validate Action
                </Button>
              </div>
            </div>

            {/* Cheat Detection Controls */}
            <div className="cheat-detection-controls">
              <h4>🔍 Cheat Detection</h4>
              <div className="detection-buttons">
                <Button variant="warning" onClick={handleDetectSpeedHack}>
                  🏃‍♂️ Detect Speed Hack
                </Button>
                <Button variant="danger" onClick={handleDetectTeleportation}>
                  📍 Detect Teleportation
                </Button>
                <Button variant="info" onClick={handleDetectActionSpam}>
                  ⚡ Detect Action Spam
                </Button>
              </div>
            </div>

            {/* Player Management */}
            <div className="player-management">
              <h4>👥 Player Management</h4>
              <div className="management-buttons">
                <Button variant="danger" onClick={handleBanPlayer}>
                  🚫 Ban Player
                </Button>
                <Button variant="success" onClick={handleUnbanPlayer}>
                  ✅ Unban Player
                </Button>
              </div>
            </div>

            {/* Player Profiles */}
            {allPlayerProfiles.length > 0 && (
              <div className="player-profiles">
                <h4>👤 Player Profiles ({allPlayerProfiles.length})</h4>
                <div className="profiles-list">
                  {allPlayerProfiles.slice(-5).map((profile) => (
                    <div key={profile.playerId} className="profile-item">
                      <div className="profile-info">
                        <span className="player-id">{profile.playerId}</span>
                        <Badge variant={profile.isBanned ? 'danger' : profile.trustScore > 0.8 ? 'success' : profile.trustScore > 0.5 ? 'warning' : 'danger'}>
                          {profile.isBanned ? 'Banned' : `Trust: ${(profile.trustScore * 100).toFixed(0)}%`}
                        </Badge>
                        <span className="warnings">
                          Warnings: {profile.warnings}
                        </span>
                        <span className="kicks">
                          Kicks: {profile.kicks}
                        </span>
                        <span className="bans">
                          Bans: {profile.bans}
                        </span>
                        <span className="suspicious">
                          Suspicious: {profile.suspiciousActions}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Cheat Detections */}
            {cheatDetections.length > 0 && (
              <div className="cheat-detections">
                <h4>⚠️ Recent Cheat Detections ({cheatDetections.length})</h4>
                <div className="detections-list">
                  {cheatDetections.map((detection, index) => (
                    <div key={index} className="detection-item">
                      <div className="detection-info">
                        <span className="player-id">{detection.playerId}</span>
                        <Badge variant={detection.severity === 'critical' ? 'danger' : detection.severity === 'high' ? 'warning' : detection.severity === 'medium' ? 'info' : 'secondary'}>
                          {detection.severity}
                        </Badge>
                        <span className="cheat-type">{detection.cheatType}</span>
                        <span className="confidence">
                          Confidence: {(detection.confidence * 100).toFixed(1)}%
                        </span>
                        <span className="action">
                          Action: {detection.action}
                        </span>
                        <span className="timestamp">
                          {new Date(detection.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Banned Players */}
            {bannedPlayers.length > 0 && (
              <div className="banned-players">
                <h4>🚫 Banned Players ({bannedPlayers.length})</h4>
                <div className="banned-list">
                  {bannedPlayers.map((player) => (
                    <div key={player.playerId} className="banned-item">
                      <div className="banned-info">
                        <span className="player-id">{player.playerId}</span>
                        <span className="ban-reason">{player.banReason}</span>
                        <span className="ban-expiry">
                          Expires: {player.banExpiry ? new Date(player.banExpiry).toLocaleString() : 'Permanent'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Latency Compensation Panel */}
        <Card variant="elevated" className="latency-compensation-panel">
          <CardBody>
            <h3>⚡ Latency Compensation</h3>
            
            {/* Latency Compensation Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Avg Latency:</span>
                <span className="stat-value">{latencyCompensationStats.averageLatency.toFixed(1)}ms</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Jitter:</span>
                <span className="stat-value">{latencyCompensationStats.averageJitter.toFixed(1)}ms</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Packet Loss:</span>
                <Badge variant={latencyCompensationStats.averagePacketLoss < 0.01 ? 'success' : latencyCompensationStats.averagePacketLoss < 0.05 ? 'warning' : 'danger'}>
                  {(latencyCompensationStats.averagePacketLoss * 100).toFixed(2)}%
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Network Quality:</span>
                <Badge variant={latencyCompensationStats.networkQuality === 'excellent' ? 'success' : latencyCompensationStats.networkQuality === 'good' ? 'info' : latencyCompensationStats.networkQuality === 'fair' ? 'warning' : 'danger'}>
                  {latencyCompensationStats.networkQuality}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Predictions/sec:</span>
                <span className="stat-value">{latencyCompensationStats.predictionsPerSecond}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Rollbacks/sec:</span>
                <span className="stat-value">{latencyCompensationStats.rollbacksPerSecond}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Interpolations/sec:</span>
                <span className="stat-value">{latencyCompensationStats.interpolationsPerSecond}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Lag Compensations/sec:</span>
                <span className="stat-value">{latencyCompensationStats.lagCompensationsPerSecond}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Compensation Efficiency:</span>
                <span className="stat-value">{(latencyCompensationStats.compensationEfficiency * 100).toFixed(1)}%</span>
              </div>
            </div>

            {/* Current Latency */}
            {currentLatency && (
              <div className="current-latency">
                <h4>📊 Current Latency</h4>
                <div className="latency-info">
                  <div className="latency-metric">
                    <span className="metric-label">Round Trip:</span>
                    <Badge variant={currentLatency.roundTripTime < 100 ? 'success' : currentLatency.roundTripTime < 200 ? 'warning' : 'danger'}>
                      {currentLatency.roundTripTime.toFixed(1)}ms
                    </Badge>
                  </div>
                  <div className="latency-metric">
                    <span className="metric-label">One Way:</span>
                    <Badge variant={currentLatency.oneWayLatency < 50 ? 'success' : currentLatency.oneWayLatency < 100 ? 'warning' : 'danger'}>
                      {currentLatency.oneWayLatency.toFixed(1)}ms
                    </Badge>
                  </div>
                  <div className="latency-metric">
                    <span className="metric-label">Jitter:</span>
                    <Badge variant={currentLatency.jitter < 10 ? 'success' : currentLatency.jitter < 20 ? 'warning' : 'danger'}>
                      {currentLatency.jitter.toFixed(1)}ms
                    </Badge>
                  </div>
                  <div className="latency-metric">
                    <span className="metric-label">Bandwidth:</span>
                    <span className="metric-value">{(currentLatency.bandwidth / 1000000).toFixed(1)}Mbps</span>
                  </div>
                </div>
              </div>
            )}

            {/* Latency Compensation Controls */}
            <div className="latency-controls">
              <h4>🎮 Compensation Controls</h4>
              <div className="control-buttons">
                <Button variant="primary" onClick={handleMeasureLatency}>
                  📏 Measure Latency
                </Button>
                <Button variant="secondary" onClick={handlePredictEntityState}>
                  🔮 Predict State
                </Button>
                <Button variant="info" onClick={handleApplyLagCompensation}>
                  ⚡ Apply Lag Compensation
                </Button>
                <Button variant="warning" onClick={handleRollbackEntityState}>
                  ↩️ Rollback State
                </Button>
                <Button variant="success" onClick={handleInterpolateEntityState}>
                  🔄 Interpolate
                </Button>
                <Button variant="danger" onClick={handleExtrapolateEntityState}>
                  🚀 Extrapolate
                </Button>
              </div>
            </div>

            {/* Latency Measurements History */}
            {latencyMeasurements.length > 0 && (
              <div className="latency-history">
                <h4>📈 Latency History ({latencyMeasurements.length})</h4>
                <div className="measurements-list">
                  {latencyMeasurements.slice(-10).map((measurement, index) => (
                    <div key={index} className="measurement-item">
                      <div className="measurement-info">
                        <span className="timestamp">
                          {new Date(measurement.timestamp).toLocaleTimeString()}
                        </span>
                        <Badge variant={measurement.quality === 'excellent' ? 'success' : measurement.quality === 'good' ? 'info' : measurement.quality === 'fair' ? 'warning' : 'danger'}>
                          {measurement.quality}
                        </Badge>
                        <span className="latency-value">
                          {measurement.oneWayLatency.toFixed(1)}ms
                        </span>
                        <span className="jitter-value">
                          Jitter: {measurement.jitter.toFixed(1)}ms
                        </span>
                        <span className="packet-loss">
                          Loss: {(measurement.packetLoss * 100).toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Prediction States */}
            {predictionStates.length > 0 && (
              <div className="prediction-states">
                <h4>🔮 Prediction States ({predictionStates.length})</h4>
                <div className="predictions-list">
                  {predictionStates.slice(-5).map((prediction, index) => (
                    <div key={index} className="prediction-item">
                      <div className="prediction-info">
                        <span className="entity-id">{prediction.entityId}</span>
                        <Badge variant={prediction.isValid ? 'success' : 'danger'}>
                          {prediction.isValid ? 'Valid' : 'Invalid'}
                        </Badge>
                        <span className="confidence">
                          Confidence: {(prediction.confidence * 100).toFixed(1)}%
                        </span>
                        <span className="predicted-time">
                          Predicted: {new Date(prediction.predictedTimestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lag Compensation Queue */}
            {lagCompensationQueue.length > 0 && (
              <div className="lag-compensation-queue">
                <h4>⚡ Lag Compensation Queue ({lagCompensationQueue.length})</h4>
                <div className="compensation-list">
                  {lagCompensationQueue.slice(-5).map((compensation, index) => (
                    <div key={index} className="compensation-item">
                      <div className="compensation-info">
                        <span className="player-id">{compensation.playerId}</span>
                        <span className="action-type">{compensation.actionType}</span>
                        <Badge variant={compensation.compensationApplied ? 'success' : 'warning'}>
                          {compensation.compensationApplied ? 'Applied' : 'Pending'}
                        </Badge>
                        <span className="latency">
                          Latency: {compensation.latency.toFixed(1)}ms
                        </span>
                        <span className="timestamp">
                          {new Date(compensation.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* State Synchronization Panel */}
        <Card variant="elevated" className="state-sync-panel">
          <CardBody>
            <h3>🔄 State Synchronization</h3>
            
            {/* State Sync Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Syncs:</span>
                <span className="stat-value">{stateSyncStats.totalSyncs}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Successful Syncs:</span>
                <Badge variant={stateSyncStats.successfulSyncs > 0 ? 'success' : 'danger'}>
                  {stateSyncStats.successfulSyncs}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Failed Syncs:</span>
                <Badge variant={stateSyncStats.failedSyncs > 0 ? 'danger' : 'success'}>
                  {stateSyncStats.failedSyncs}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Latency:</span>
                <span className="stat-value">{stateSyncStats.averageLatency.toFixed(1)}ms</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Compression Ratio:</span>
                <span className="stat-value">{stateSyncStats.compressionRatio.toFixed(2)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Conflicts Resolved:</span>
                <span className="stat-value">{stateSyncStats.conflictsResolved}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">State Size:</span>
                <span className="stat-value">{Math.round(stateSyncStats.stateSize / 1024)}KB</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Players:</span>
                <span className="stat-value">{stateSyncStats.activePlayers}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Pets:</span>
                <span className="stat-value">{stateSyncStats.activePets}</span>
              </div>
            </div>

            {/* Game State Management */}
            <div className="game-state-management">
              <h4>🎮 Game State Management</h4>
              <div className="game-state-controls">
                <div className="input-group">
                  <input
                    type="text"
                    placeholder="Game ID"
                    value={currentGameId}
                    onChange={(e) => setCurrentGameId(e.target.value)}
                  />
                  <Button variant="primary" onClick={handleCreateGameState}>
                    🏗️ Create Game State
                  </Button>
                </div>
                <Button variant="success" onClick={handleSynchronizeState}>
                  🔄 Synchronize State
                </Button>
              </div>
            </div>

            {/* Player Action Management */}
            <div className="player-action-management">
              <h4>👤 Player Actions</h4>
              <div className="action-controls">
                <Button variant="primary" onClick={handleAddPlayerAction}>
                  ➕ Add Player Action
                </Button>
                <Button variant="secondary" onClick={handleUpdatePlayerState}>
                  📊 Update Player State
                </Button>
              </div>
            </div>

            {/* Pet Behavior Management */}
            <div className="pet-behavior-management">
              <h4>🐾 Pet Behaviors</h4>
              <div className="behavior-controls">
                <Button variant="primary" onClick={handleAddPetBehavior}>
                  ➕ Add Pet Behavior
                </Button>
                <Button variant="secondary" onClick={handleUpdatePetState}>
                  📊 Update Pet State
                </Button>
              </div>
            </div>

            {/* Game States */}
            {allGameStates.length > 0 && (
              <div className="game-states">
                <h4>🎯 Game States ({allGameStates.length})</h4>
                <div className="states-list">
                  {allGameStates.map((gameState) => (
                    <div key={gameState.gameId} className="state-item">
                      <div className="state-info">
                        <span className="game-id">{gameState.gameId}</span>
                        <Badge variant="info">
                          v{gameState.version}
                        </Badge>
                        <span className="players-count">
                          {gameState.players.size} players
                        </span>
                        <span className="pets-count">
                          {gameState.pets.size} pets
                        </span>
                        <span className="timestamp">
                          {new Date(gameState.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="state-details">
                        <span className="world-info">
                          World: {gameState.world.worldId} | Weather: {gameState.world.weather}
                        </span>
                        <span className="quest-info">
                          Quest: {gameState.quest.questId} | Status: {gameState.quest.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Actions */}
            {pendingActions.length > 0 && (
              <div className="pending-actions">
                <h4>⏳ Pending Player Actions ({pendingActions.length})</h4>
                <div className="actions-list">
                  {pendingActions.slice(-5).map((action, index) => (
                    <div key={index} className="action-item">
                      <div className="action-info">
                        <span className="action-type">{action.actionType}</span>
                        <Badge variant="secondary">
                          Priority: {action.priority}
                        </Badge>
                        <span className="sequence">
                          Seq: {action.sequenceNumber}
                        </span>
                        <span className="timestamp">
                          {new Date(action.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Pending Behaviors */}
            {pendingBehaviors.length > 0 && (
              <div className="pending-behaviors">
                <h4>⏳ Pending Pet Behaviors ({pendingBehaviors.length})</h4>
                <div className="behaviors-list">
                  {pendingBehaviors.slice(-5).map((behavior, index) => (
                    <div key={index} className="behavior-item">
                      <div className="behavior-info">
                        <span className="behavior-type">{behavior.behaviorType}</span>
                        <Badge variant="secondary">
                          Priority: {behavior.priority}
                        </Badge>
                        <span className="mood">
                          Mood: {behavior.mood}
                        </span>
                        <span className="timestamp">
                          {new Date(behavior.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* State Conflicts */}
            {stateConflicts.length > 0 && (
              <div className="state-conflicts">
                <h4>⚠️ State Conflicts ({stateConflicts.length})</h4>
                <div className="conflicts-list">
                  {stateConflicts.map((conflict) => (
                    <div key={conflict.conflictId} className="conflict-item">
                      <div className="conflict-info">
                        <span className="conflict-id">{conflict.conflictId}</span>
                        <Badge variant={conflict.resolution === 'resolved' ? 'success' : conflict.resolution === 'failed' ? 'danger' : 'warning'}>
                          {conflict.resolution}
                        </Badge>
                        <span className="entity-type">{conflict.entityType}</span>
                        <span className="entity-id">{conflict.entityId}</span>
                        <span className="timestamp">
                          {new Date(conflict.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Skill-Based Matchmaking Panel */}
        <Card variant="elevated" className="matchmaking-panel">
          <CardBody>
            <h3>🎯 Skill-Based Matchmaking</h3>
            
            {/* Matchmaking Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Matches:</span>
                <span className="stat-value">{matchmakingStats.totalMatches}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Successful Matches:</span>
                <Badge variant={matchmakingStats.successfulMatches > 0 ? 'success' : 'danger'}>
                  {matchmakingStats.successfulMatches}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Queue Size:</span>
                <Badge variant={matchmakingStats.queueSize > 0 ? 'info' : 'secondary'}>
                  {matchmakingStats.queueSize}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Players:</span>
                <span className="stat-value">{matchmakingStats.activePlayers}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Wait Time:</span>
                <span className="stat-value">{Math.round(matchmakingStats.averageWaitTime / 1000)}s</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Skill Variance:</span>
                <span className="stat-value">{matchmakingStats.averageSkillVariance.toFixed(1)}</span>
              </div>
            </div>

            {/* Player Profile Management */}
            <div className="profile-management">
              <h4>👤 Player Profile</h4>
              <div className="profile-controls">
                <Button variant="primary" onClick={handleCreatePlayerProfile}>
                  🏗️ Create Profile
                </Button>
                <Button variant="secondary" onClick={handleUpdatePerformance}>
                  📊 Update Performance
                </Button>
                <Button variant="info" onClick={handleUpdateBehaviorMetrics}>
                  🧠 Update Behavior
                </Button>
              </div>
            </div>

            {/* Matchmaking Preferences */}
            <div className="matchmaking-preferences">
              <h4>⚙️ Matchmaking Preferences</h4>
              <div className="preferences-grid">
                <div className="preference-item">
                  <label>Max Wait Time (ms):</label>
                  <input
                    type="number"
                    value={matchmakingPreferences.maxWaitTime}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, maxWaitTime: parseInt(e.target.value) || 300000 }))}
                  />
                </div>
                <div className="preference-item">
                  <label>Skill Tolerance:</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="1.0"
                    value={matchmakingPreferences.skillTolerance}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, skillTolerance: parseFloat(e.target.value) || 0.2 }))}
                  />
                </div>
                <div className="preference-item">
                  <label>Team Size:</label>
                  <input
                    type="number"
                    min="2"
                    max="8"
                    value={matchmakingPreferences.preferredTeamSize}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, preferredTeamSize: parseInt(e.target.value) || 4 }))}
                  />
                </div>
                <div className="preference-item">
                  <label>Region:</label>
                  <select
                    value={matchmakingPreferences.region}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, region: e.target.value }))}
                  >
                    <option value="global">Global</option>
                    <option value="na">North America</option>
                    <option value="eu">Europe</option>
                    <option value="asia">Asia</option>
                  </select>
                </div>
                <div className="preference-item">
                  <label>Play Style:</label>
                  <select
                    value={matchmakingPreferences.playStyle}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, playStyle: e.target.value as any }))}
                  >
                    <option value="aggressive">Aggressive</option>
                    <option value="defensive">Defensive</option>
                    <option value="balanced">Balanced</option>
                  </select>
                </div>
                <div className="preference-item">
                  <label>Experience Level:</label>
                  <select
                    value={matchmakingPreferences.experienceLevel}
                    onChange={(e) => setMatchmakingPreferences(prev => ({ ...prev, experienceLevel: e.target.value as any }))}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="expert">Expert</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Queue Management */}
            <div className="queue-management">
              <h4>🎮 Queue Management</h4>
              <div className="queue-controls">
                <Button variant="success" onClick={handleJoinMatchmakingQueue}>
                  🚀 Join Queue
                </Button>
                <Button variant="danger" onClick={handleLeaveMatchmakingQueue}>
                  🛑 Leave Queue
                </Button>
              </div>
            </div>

            {/* Player Profiles */}
            {allPlayerProfiles.length > 0 && (
              <div className="player-profiles">
                <h4>👥 Player Profiles ({allPlayerProfiles.length})</h4>
                <div className="profiles-list">
                  {allPlayerProfiles.map((profile) => (
                    <div key={profile.playerId} className="profile-item">
                      <div className="profile-info">
                        <span className="player-name">{profile.playerName}</span>
                        <Badge variant={profile.skillRating > 1200 ? 'success' : profile.skillRating < 800 ? 'warning' : 'info'}>
                          Skill: {profile.skillRating}
                        </Badge>
                        <Badge variant="secondary">
                          MMR: {profile.mmr}
                        </Badge>
                        <span className="win-rate">Win Rate: {(profile.winRate * 100).toFixed(1)}%</span>
                        <span className="games-played">Games: {profile.gamesPlayed}</span>
                      </div>
                      <div className="behavior-metrics">
                        <span className="metric">Aggression: {profile.behaviorMetrics.aggression.toFixed(2)}</span>
                        <span className="metric">Cooperation: {profile.behaviorMetrics.cooperation.toFixed(2)}</span>
                        <span className="metric">Strategy: {profile.behaviorMetrics.strategy.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Matchmaking Queue */}
            {matchmakingQueue.length > 0 && (
              <div className="matchmaking-queue">
                <h4>⏳ Matchmaking Queue ({matchmakingQueue.length})</h4>
                <div className="queue-list">
                  {matchmakingQueue.map((queueEntry) => (
                    <div key={queueEntry.playerId} className="queue-item">
                      <div className="queue-info">
                        <span className="player-id">{queueEntry.playerId}</span>
                        <span className="wait-time">
                          Wait: {Math.round((Date.now() - queueEntry.queuedAt) / 1000)}s
                        </span>
                        <Badge variant="info">
                          Priority: {queueEntry.priority}
                        </Badge>
                        <span className="region">{queueEntry.region}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Matches */}
            {activeMatches.length > 0 && (
              <div className="active-matches">
                <h4>🎯 Active Matches ({activeMatches.length})</h4>
                <div className="matches-list">
                  {activeMatches.map((match) => (
                    <div key={match.matchId} className="match-item">
                      <div className="match-info">
                        <span className="match-id">{match.matchId}</span>
                        <Badge variant={match.difficulty === 'easy' ? 'success' : match.difficulty === 'hard' ? 'danger' : 'warning'}>
                          {match.difficulty}
                        </Badge>
                        <span className="players-count">{match.players.length} players</span>
                        <span className="avg-skill">Avg Skill: {match.averageSkillRating.toFixed(0)}</span>
                        <span className="skill-variance">Variance: {match.skillVariance.toFixed(1)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Match History */}
            {matchHistory.length > 0 && (
              <div className="match-history">
                <h4>📚 Recent Match History ({matchHistory.length})</h4>
                <div className="history-list">
                  {matchHistory.slice(-5).map((match) => (
                    <div key={match.matchId} className="history-item">
                      <div className="history-info">
                        <span className="match-time">
                          {new Date(match.createdAt).toLocaleTimeString()}
                        </span>
                        <span className="players-count">{match.players.length} players</span>
                        <Badge variant={match.status === 'accepted' ? 'success' : match.status === 'rejected' ? 'danger' : 'warning'}>
                          {match.status}
                        </Badge>
                        <span className="quest-id">Quest: {match.questId}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* AI-Monitored Chat Panel */}
        <Card variant="elevated" className="chat-panel">
          <CardBody>
            <h3>💬 AI-Monitored Chat</h3>
            
            {/* Chat Stats */}
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-label">Total Messages:</span>
                <span className="stat-value">{chatStats.totalMessages}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Messages/Min:</span>
                <span className="stat-value">{chatStats.messagesPerMinute}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">Active Users:</span>
                <Badge variant={chatStats.activeUsers > 0 ? 'success' : 'danger'}>
                  {chatStats.activeUsers}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Avg Sentiment:</span>
                <Badge variant={chatStats.averageSentiment > 0.1 ? 'success' : chatStats.averageSentiment < -0.1 ? 'danger' : 'secondary'}>
                  {chatStats.averageSentiment.toFixed(2)}
                </Badge>
              </div>
              <div className="stat-item">
                <span className="stat-label">Moderation Actions:</span>
                <span className="stat-value">{chatStats.moderationActions}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">AI Responses:</span>
                <span className="stat-value">{chatStats.aiResponses}</span>
              </div>
            </div>

            {/* Channel Selection */}
            <div className="channel-selection">
              <h4>📺 Channels</h4>
              <div className="channels-list">
                {allChatChannels.map((channel) => (
                  <div key={channel.id} className="channel-item">
                    <div className="channel-info">
                      <span className="channel-name">{channel.name}</span>
                      <Badge variant={channel.type === 'global' ? 'primary' : channel.type === 'room' ? 'success' : 'secondary'}>
                        {channel.type}
                      </Badge>
                      <span className="channel-participants">
                        {channel.participants.size} participants
                      </span>
                    </div>
                    <div className="channel-actions">
                      <Button 
                        variant="secondary" 
                        size="small"
                        onClick={() => handleJoinChatChannel(channel.id)}
                      >
                        Join
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
              <Button variant="primary" onClick={handleCreateChatChannel}>
                🏗️ Create Channel
              </Button>
            </div>

            {/* Chat Messages */}
            <div className="chat-messages">
              <h4>💬 Messages ({chatMessages.length})</h4>
              <div className="messages-container">
                {chatMessages.length === 0 ? (
                  <p className="no-messages">No messages yet</p>
                ) : (
                  chatMessages.map((msg) => (
                    <div key={msg.id} className="chat-message">
                      <div className="message-header">
                        <span className="message-sender">{msg.senderName}</span>
                        <Badge variant={msg.type === 'ai' ? 'info' : msg.type === 'system' ? 'warning' : 'secondary'}>
                          {msg.type}
                        </Badge>
                        <span className="message-time">
                          {new Date(msg.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="message-content">
                        <span className="message-text">{msg.content}</span>
                        {msg.metadata?.sentiment && (
                          <div className="sentiment-info">
                            <Badge variant={msg.metadata.sentiment.label === 'positive' ? 'success' : msg.metadata.sentiment.label === 'negative' ? 'danger' : 'secondary'}>
                              {msg.metadata.sentiment.label} ({msg.metadata.sentiment.score.toFixed(2)})
                            </Badge>
                          </div>
                        )}
                        {msg.metadata?.moderation && msg.metadata.moderation.action !== 'approve' && (
                          <div className="moderation-info">
                            <Badge variant="warning">
                              {msg.metadata.moderation.action}: {msg.metadata.moderation.reason}
                            </Badge>
                          </div>
                        )}
                        {msg.metadata?.aiResponse?.shouldRespond && (
                          <div className="ai-response">
                            <Badge variant="info">AI Response: {msg.metadata.aiResponse.response}</Badge>
                          </div>
                        )}
                        {msg.metadata?.reactions && msg.metadata.reactions.length > 0 && (
                          <div className="message-reactions">
                            {msg.metadata.reactions.map((reaction, index) => (
                              <span key={index} className="reaction">
                                {reaction.emoji} ({reaction.userId})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="message-actions">
                        <Button 
                          variant="secondary" 
                          size="small"
                          onClick={() => handleAddReaction(msg.id, '👍')}
                        >
                          👍
                        </Button>
                        <Button 
                          variant="secondary" 
                          size="small"
                          onClick={() => handleAddReaction(msg.id, '❤️')}
                        >
                          ❤️
                        </Button>
                        <Button 
                          variant="secondary" 
                          size="small"
                          onClick={() => handleAddReaction(msg.id, '😂')}
                        >
                          😂
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Chat Input */}
            <div className="chat-input">
              <div className="input-group">
                <select
                  value={selectedChannel}
                  onChange={(e) => setSelectedChannel(e.target.value)}
                  disabled={!isConnected}
                >
                  {allChatChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      {channel.name} ({channel.type})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendChat()}
                  disabled={!isConnected}
                />
                <Button
                  variant="primary"
                  onClick={handleSendChat}
                  disabled={!isConnected || !chatInput.trim()}
                >
                  Send
                </Button>
              </div>
            </div>

            {/* Active Users */}
            {activeChatUsers.length > 0 && (
              <div className="active-users">
                <h4>👥 Active Users ({activeChatUsers.length})</h4>
                <div className="users-list">
                  {activeChatUsers.map((userId) => (
                    <Badge key={userId} variant="info">
                      {userId}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Logs Panel */}
        <Card variant="elevated" className="logs-panel">
          <CardBody>
            <h3>📝 System Logs</h3>
            <div className="logs-container">
              {logs.map((log, index) => (
                <div key={index} className={`log-entry log-${log.type}`}>
                  <span className="log-time">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                  <span className="log-message">{log.message}</span>
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  )
}

