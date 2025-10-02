import { EventManager } from './EventManager'

export interface PlayerSkillProfile {
  playerId: string
  playerName: string
  skillRating: number
  mmr: number // Matchmaking Rating
  gamesPlayed: number
  gamesWon: number
  gamesLost: number
  winRate: number
  averageScore: number
  playTime: number
  lastPlayed: number
  preferredDifficulty: 'easy' | 'medium' | 'hard' | 'expert'
  preferredGameMode: 'coop' | 'competitive' | 'casual'
  preferredQuestTypes: string[]
  behaviorMetrics: BehaviorMetrics
  performanceHistory: PerformanceSnapshot[]
}

export interface BehaviorMetrics {
  aggression: number // 0-1
  cooperation: number // 0-1
  strategy: number // 0-1
  adaptability: number // 0-1
  communication: number // 0-1
  leadership: number // 0-1
}

export interface PerformanceSnapshot {
  timestamp: number
  questId: string
  score: number
  completionTime: number
  objectivesCompleted: number
  totalObjectives: number
  deaths: number
  assists: number
  kills: number
  skillRatingChange: number
}

export interface MatchmakingPreferences {
  maxWaitTime: number // milliseconds
  skillTolerance: number // percentage
  preferredTeamSize: number
  avoidPlayers: string[]
  preferredPlayers: string[]
  region: string
  language: string
  playStyle: 'aggressive' | 'defensive' | 'balanced'
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'expert'
}

export interface MatchmakingQueue {
  playerId: string
  preferences: MatchmakingPreferences
  queuedAt: number
  estimatedWaitTime: number
  priority: number
  region: string
  gameMode: string
}

export interface MatchResult {
  matchId: string
  players: PlayerSkillProfile[]
  averageSkillRating: number
  skillVariance: number
  estimatedDuration: number
  difficulty: string
  questId: string
  createdAt: number
  status: 'pending' | 'accepted' | 'rejected' | 'expired'
}

export interface MatchmakingConfig {
  enableSkillBasedMatching: boolean
  enablePreferenceMatching: boolean
  enableBehavioralMatching: boolean
  skillToleranceDefault: number
  maxQueueTime: number
  minPlayersPerMatch: number
  maxPlayersPerMatch: number
  skillRatingDecayRate: number
  mmrUpdateRate: number
  enableRegionMatching: boolean
  enableLanguageMatching: boolean
  enableAntiSmurf: boolean
  enableSkillProgression: boolean
  enableLogging: boolean
}

export interface MatchmakingStats {
  totalMatches: number
  successfulMatches: number
  failedMatches: number
  averageWaitTime: number
  averageSkillVariance: number
  queueSize: number
  activePlayers: number
  skillDistribution: Map<string, number>
  regionDistribution: Map<string, number>
  lastMatchTime: number
}

export class MatchmakingManager {
  private static instance: MatchmakingManager
  private eventManager: EventManager
  private config: MatchmakingConfig
  private stats: MatchmakingStats
  private isInitialized: boolean = false
  
  // Data storage
  private playerProfiles: Map<string, PlayerSkillProfile> = new Map()
  private matchmakingQueue: Map<string, MatchmakingQueue> = new Map()
  private activeMatches: Map<string, MatchResult> = new Map()
  private matchHistory: MatchResult[] = []
  
  // Algorithms
  private skillCalculator: SkillCalculator
  private matchmaker: Matchmaker
  private queueManager: QueueManager
  
  // Timers
  private matchmakingTimer: NodeJS.Timeout | null = null
  private statsTimer: NodeJS.Timeout | null = null
  private cleanupTimer: NodeJS.Timeout | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.skillCalculator = new SkillCalculator()
    this.matchmaker = new Matchmaker()
    this.queueManager = new QueueManager()
    
    this.initializeMatchmakingManager()
  }

  public static getInstance(eventManager?: EventManager): MatchmakingManager {
    if (!MatchmakingManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first MatchmakingManager instantiation')
      }
      MatchmakingManager.instance = new MatchmakingManager(eventManager)
    }
    return MatchmakingManager.instance
  }

  private getDefaultConfig(): MatchmakingConfig {
    return {
      enableSkillBasedMatching: true,
      enablePreferenceMatching: true,
      enableBehavioralMatching: true,
      skillToleranceDefault: 0.2, // 20% skill tolerance
      maxQueueTime: 300000, // 5 minutes
      minPlayersPerMatch: 2,
      maxPlayersPerMatch: 8,
      skillRatingDecayRate: 0.01, // 1% per day
      mmrUpdateRate: 1000, // Update every second
      enableRegionMatching: true,
      enableLanguageMatching: true,
      enableAntiSmurf: true,
      enableSkillProgression: true,
      enableLogging: true
    }
  }

  private getDefaultStats(): MatchmakingStats {
    return {
      totalMatches: 0,
      successfulMatches: 0,
      failedMatches: 0,
      averageWaitTime: 0,
      averageSkillVariance: 0,
      queueSize: 0,
      activePlayers: 0,
      skillDistribution: new Map(),
      regionDistribution: new Map(),
      lastMatchTime: 0
    }
  }

  private async initializeMatchmakingManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.startMatchmakingTimer()
      this.startStatsTimer()
      this.startCleanupTimer()
      
      this.log('Matchmaking Manager initialized', 'info')
      
      this.eventManager.emit('matchmaking-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Matchmaking Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('matchmaking-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Game events
    this.eventManager.on('game:quest:completed', (data) => {
      this.handleQuestCompleted(data)
    })

    this.eventManager.on('game:quest:failed', (data) => {
      this.handleQuestFailed(data)
    })

    this.eventManager.on('game:player:joined', (data) => {
      this.handlePlayerJoined(data)
    })

    this.eventManager.on('game:player:left', (data) => {
      this.handlePlayerLeft(data)
    })

    // Room events
    this.eventManager.on('room-manager:room-completed', (data) => {
      this.handleRoomCompleted(data)
    })
  }

  public createPlayerProfile(playerId: string, playerName: string, initialSkillRating: number = 1000): PlayerSkillProfile {
    const profile: PlayerSkillProfile = {
      playerId,
      playerName,
      skillRating: initialSkillRating,
      mmr: initialSkillRating,
      gamesPlayed: 0,
      gamesWon: 0,
      gamesLost: 0,
      winRate: 0,
      averageScore: 0,
      playTime: 0,
      lastPlayed: Date.now(),
      preferredDifficulty: 'medium',
      preferredGameMode: 'casual',
      preferredQuestTypes: [],
      behaviorMetrics: {
        aggression: 0.5,
        cooperation: 0.5,
        strategy: 0.5,
        adaptability: 0.5,
        communication: 0.5,
        leadership: 0.5
      },
      performanceHistory: []
    }

    this.playerProfiles.set(playerId, profile)
    this.log(`Player profile created: ${playerName} (${playerId})`, 'info')
    
    this.eventManager.emit('matchmaking-manager:profile-created', {
      profile,
      timestamp: Date.now()
    })

    return profile
  }

  public joinMatchmakingQueue(playerId: string, preferences: Partial<MatchmakingPreferences> = {}): boolean {
    try {
      const profile = this.playerProfiles.get(playerId)
      if (!profile) {
        this.log(`Player profile not found: ${playerId}`, 'warn')
        return false
      }

      if (this.matchmakingQueue.has(playerId)) {
        this.log(`Player already in queue: ${playerId}`, 'warn')
        return false
      }

      const queueEntry: MatchmakingQueue = {
        playerId,
        preferences: {
          maxWaitTime: preferences.maxWaitTime || this.config.maxQueueTime,
          skillTolerance: preferences.skillTolerance || this.config.skillToleranceDefault,
          preferredTeamSize: preferences.preferredTeamSize || 4,
          avoidPlayers: preferences.avoidPlayers || [],
          preferredPlayers: preferences.preferredPlayers || [],
          region: preferences.region || 'global',
          language: preferences.language || 'en',
          playStyle: preferences.playStyle || 'balanced',
          experienceLevel: preferences.experienceLevel || 'intermediate',
          ...preferences
        },
        queuedAt: Date.now(),
        estimatedWaitTime: this.calculateEstimatedWaitTime(profile),
        priority: this.calculateQueuePriority(profile),
        region: preferences.region || 'global',
        gameMode: preferences.preferredGameMode || profile.preferredGameMode
      }

      this.matchmakingQueue.set(playerId, queueEntry)
      this.stats.queueSize = this.matchmakingQueue.size

      this.log(`Player joined matchmaking queue: ${profile.playerName}`, 'info')
      
      this.eventManager.emit('matchmaking-manager:player-queued', {
        playerId,
        queueEntry,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to join matchmaking queue: ${error}`, 'error')
      return false
    }
  }

  public leaveMatchmakingQueue(playerId: string): boolean {
    try {
      const queueEntry = this.matchmakingQueue.get(playerId)
      if (!queueEntry) {
        return false
      }

      this.matchmakingQueue.delete(playerId)
      this.stats.queueSize = this.matchmakingQueue.size

      this.log(`Player left matchmaking queue: ${playerId}`, 'info')
      
      this.eventManager.emit('matchmaking-manager:player-left-queue', {
        playerId,
        waitTime: Date.now() - queueEntry.queuedAt,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to leave matchmaking queue: ${error}`, 'error')
      return false
    }
  }

  public findMatches(): void {
    try {
      if (this.matchmakingQueue.size < this.config.minPlayersPerMatch) {
        return
      }

      const matches = this.matchmaker.findMatches(
        Array.from(this.matchmakingQueue.values()),
        this.playerProfiles,
        this.config
      )

      for (const match of matches) {
        this.processMatch(match)
      }
    } catch (error) {
      this.log(`Failed to find matches: ${error}`, 'error')
    }
  }

  private processMatch(match: MatchResult): void {
    try {
      // Remove players from queue
      for (const player of match.players) {
        this.matchmakingQueue.delete(player.playerId)
      }

      // Add to active matches
      this.activeMatches.set(match.matchId, match)
      this.matchHistory.push(match)

      // Update stats
      this.stats.totalMatches++
      this.stats.successfulMatches++
      this.stats.queueSize = this.matchmakingQueue.size
      this.stats.lastMatchTime = Date.now()

      this.log(`Match created: ${match.matchId} with ${match.players.length} players`, 'info')
      
      this.eventManager.emit('matchmaking-manager:match-created', {
        match,
        timestamp: Date.now()
      })
    } catch (error) {
      this.log(`Failed to process match: ${error}`, 'error')
      this.stats.failedMatches++
    }
  }

  public updatePlayerPerformance(playerId: string, performance: PerformanceSnapshot): void {
    try {
      const profile = this.playerProfiles.get(playerId)
      if (!profile) {
        return
      }

      // Add performance snapshot
      profile.performanceHistory.push(performance)
      
      // Limit history size
      if (profile.performanceHistory.length > 100) {
        profile.performanceHistory.shift()
      }

      // Update skill rating
      const newSkillRating = this.skillCalculator.calculateNewSkillRating(
        profile,
        performance,
        this.config
      )

      profile.skillRating = newSkillRating
      profile.mmr = this.skillCalculator.calculateMMR(profile)
      profile.lastPlayed = Date.now()

      // Update win/loss stats
      if (performance.score > 0) {
        profile.gamesWon++
      } else {
        profile.gamesLost++
      }

      profile.gamesPlayed++
      profile.winRate = profile.gamesWon / profile.gamesPlayed
      profile.averageScore = this.calculateAverageScore(profile)

      this.log(`Player performance updated: ${profile.playerName} (${performance.skillRatingChange > 0 ? '+' : ''}${performance.skillRatingChange})`, 'debug')
      
      this.eventManager.emit('matchmaking-manager:performance-updated', {
        playerId,
        performance,
        newSkillRating,
        timestamp: Date.now()
      })
    } catch (error) {
      this.log(`Failed to update player performance: ${error}`, 'error')
    }
  }

  public updateBehaviorMetrics(playerId: string, metrics: Partial<BehaviorMetrics>): void {
    try {
      const profile = this.playerProfiles.get(playerId)
      if (!profile) {
        return
      }

      profile.behaviorMetrics = {
        ...profile.behaviorMetrics,
        ...metrics
      }

      this.log(`Behavior metrics updated for: ${profile.playerName}`, 'debug')
      
      this.eventManager.emit('matchmaking-manager:behavior-updated', {
        playerId,
        metrics: profile.behaviorMetrics,
        timestamp: Date.now()
      })
    } catch (error) {
      this.log(`Failed to update behavior metrics: ${error}`, 'error')
    }
  }

  private calculateEstimatedWaitTime(profile: PlayerSkillProfile): number {
    // Simple estimation based on skill rating and queue size
    const baseWaitTime = 30000 // 30 seconds
    const skillFactor = Math.abs(profile.skillRating - 1000) / 1000 // Normalize skill deviation
    const queueFactor = this.matchmakingQueue.size / 10 // Queue size factor
    
    return baseWaitTime + (skillFactor * 60000) + (queueFactor * 10000)
  }

  private calculateQueuePriority(profile: PlayerSkillProfile): number {
    // Higher priority for players who have been waiting longer
    // Lower priority for very high/low skill players (harder to match)
    const skillDeviation = Math.abs(profile.skillRating - 1000) / 1000
    const basePriority = 100
    const skillPenalty = skillDeviation * 50
    
    return basePriority - skillPenalty
  }

  private calculateAverageScore(profile: PlayerSkillProfile): number {
    if (profile.performanceHistory.length === 0) {
      return 0
    }

    const totalScore = profile.performanceHistory.reduce((sum, snapshot) => sum + snapshot.score, 0)
    return totalScore / profile.performanceHistory.length
  }

  private handleQuestCompleted(data: any): void {
    const { playerId, questId, score, completionTime, objectivesCompleted, totalObjectives } = data
    
    const performance: PerformanceSnapshot = {
      timestamp: Date.now(),
      questId,
      score: score || 100,
      completionTime: completionTime || 300000,
      objectivesCompleted: objectivesCompleted || totalObjectives,
      totalObjectives: totalObjectives || objectivesCompleted,
      deaths: 0,
      assists: 0,
      kills: 0,
      skillRatingChange: 0 // Will be calculated
    }

    this.updatePlayerPerformance(playerId, performance)
  }

  private handleQuestFailed(data: any): void {
    const { playerId, questId, completionTime, objectivesCompleted, totalObjectives } = data
    
    const performance: PerformanceSnapshot = {
      timestamp: Date.now(),
      questId,
      score: 0,
      completionTime: completionTime || 300000,
      objectivesCompleted: objectivesCompleted || 0,
      totalObjectives: totalObjectives || objectivesCompleted,
      deaths: 1,
      assists: 0,
      kills: 0,
      skillRatingChange: 0 // Will be calculated
    }

    this.updatePlayerPerformance(playerId, performance)
  }

  private handlePlayerJoined(data: any): void {
    const { playerId, playerName } = data
    
    if (!this.playerProfiles.has(playerId)) {
      this.createPlayerProfile(playerId, playerName)
    }
  }

  private handlePlayerLeft(data: any): void {
    const { playerId } = data
    
    // Remove from queue if present
    this.leaveMatchmakingQueue(playerId)
  }

  private handleRoomCompleted(data: any): void {
    const { roomId, success, players } = data
    
    // Update performance for all players
    for (const player of players) {
      const performance: PerformanceSnapshot = {
        timestamp: Date.now(),
        questId: roomId,
        score: success ? 100 : 0,
        completionTime: 300000,
        objectivesCompleted: success ? 5 : 2,
        totalObjectives: 5,
        deaths: success ? 0 : 1,
        assists: 2,
        kills: success ? 3 : 1,
        skillRatingChange: 0
      }

      this.updatePlayerPerformance(player.playerId, performance)
    }
  }

  private startMatchmakingTimer(): void {
    this.matchmakingTimer = setInterval(() => {
      this.findMatches()
    }, 2000) // Check every 2 seconds
  }

  private stopMatchmakingTimer(): void {
    if (this.matchmakingTimer) {
      clearInterval(this.matchmakingTimer)
      this.matchmakingTimer = null
    }
  }

  private startStatsTimer(): void {
    this.statsTimer = setInterval(() => {
      this.updateStatsMetrics()
    }, 10000) // Update every 10 seconds
  }

  private stopStatsTimer(): void {
    if (this.statsTimer) {
      clearInterval(this.statsTimer)
      this.statsTimer = null
    }
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.performCleanup()
    }, 60000) // Clean up every minute
  }

  private stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  private updateStatsMetrics(): void {
    this.stats.activePlayers = this.playerProfiles.size
    this.stats.queueSize = this.matchmakingQueue.size
    
    // Update skill distribution
    this.stats.skillDistribution.clear()
    for (const profile of this.playerProfiles.values()) {
      const skillRange = Math.floor(profile.skillRating / 100) * 100
      const count = this.stats.skillDistribution.get(skillRange.toString()) || 0
      this.stats.skillDistribution.set(skillRange.toString(), count + 1)
    }

    // Update region distribution
    this.stats.regionDistribution.clear()
    for (const queueEntry of this.matchmakingQueue.values()) {
      const count = this.stats.regionDistribution.get(queueEntry.region) || 0
      this.stats.regionDistribution.set(queueEntry.region, count + 1)
    }
  }

  private performCleanup(): void {
    const now = Date.now()
    
    // Remove expired queue entries
    for (const [playerId, queueEntry] of this.matchmakingQueue) {
      if (now - queueEntry.queuedAt > queueEntry.preferences.maxWaitTime) {
        this.matchmakingQueue.delete(playerId)
        this.log(`Removed expired queue entry: ${playerId}`, 'debug')
      }
    }

    // Remove old matches
    this.matchHistory = this.matchHistory.filter(match => 
      now - match.createdAt < 86400000 // Keep for 24 hours
    )

    // Apply skill rating decay
    if (this.config.enableSkillProgression) {
      for (const profile of this.playerProfiles.values()) {
        const daysSinceLastPlay = (now - profile.lastPlayed) / 86400000
        if (daysSinceLastPlay > 7) { // Decay after 7 days
          const decayAmount = profile.skillRating * this.config.skillRatingDecayRate * daysSinceLastPlay
          profile.skillRating = Math.max(500, profile.skillRating - decayAmount)
        }
      }
    }

    this.log('Matchmaking cleanup performed', 'debug')
  }

  public getPlayerProfile(playerId: string): PlayerSkillProfile | undefined {
    return this.playerProfiles.get(playerId)
  }

  public getAllPlayerProfiles(): PlayerSkillProfile[] {
    return Array.from(this.playerProfiles.values())
  }

  public getMatchmakingQueue(): MatchmakingQueue[] {
    return Array.from(this.matchmakingQueue.values())
  }

  public getActiveMatches(): MatchResult[] {
    return Array.from(this.activeMatches.values())
  }

  public getMatchHistory(): MatchResult[] {
    return [...this.matchHistory]
  }

  public getStats(): MatchmakingStats {
    return { ...this.stats }
  }

  public updateConfig(newConfig: Partial<MatchmakingConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.log('Matchmaking configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[MatchmakingManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopMatchmakingTimer()
    this.stopStatsTimer()
    this.stopCleanupTimer()
    
    this.playerProfiles.clear()
    this.matchmakingQueue.clear()
    this.activeMatches.clear()
    this.matchHistory = []
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Matchmaking Manager destroyed', 'info')
  }
}

// Supporting Classes
class SkillCalculator {
  calculateNewSkillRating(profile: PlayerSkillProfile, performance: PerformanceSnapshot, config: MatchmakingConfig): number {
    // ELO-based skill rating calculation
    const kFactor = this.getKFactor(profile.gamesPlayed)
    const expectedScore = this.calculateExpectedScore(profile.skillRating, 1000) // Assume average opponent
    const actualScore = performance.score / 100 // Normalize to 0-1
    
    const ratingChange = kFactor * (actualScore - expectedScore)
    const newRating = profile.skillRating + ratingChange
    
    performance.skillRatingChange = ratingChange
    
    return Math.max(100, Math.min(3000, newRating)) // Clamp between 100-3000
  }

  calculateMMR(profile: PlayerSkillProfile): number {
    // MMR calculation based on skill rating and recent performance
    const recentPerformance = profile.performanceHistory.slice(-10) // Last 10 games
    const averageRecentScore = recentPerformance.length > 0 
      ? recentPerformance.reduce((sum, p) => sum + p.score, 0) / recentPerformance.length
      : 0
    
    const mmrBonus = (averageRecentScore - 50) * 2 // Bonus for recent performance
    return Math.max(100, Math.min(3000, profile.skillRating + mmrBonus))
  }

  private getKFactor(gamesPlayed: number): number {
    // Higher K-factor for new players, lower for experienced players
    if (gamesPlayed < 10) return 40
    if (gamesPlayed < 30) return 30
    if (gamesPlayed < 100) return 20
    return 10
  }

  private calculateExpectedScore(playerRating: number, opponentRating: number): number {
    return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400))
  }
}

class Matchmaker {
  findMatches(queueEntries: MatchmakingQueue[], profiles: Map<string, PlayerSkillProfile>, config: MatchmakingConfig): MatchResult[] {
    const matches: MatchResult[] = []
    const usedPlayers = new Set<string>()
    
    // Sort by priority (higher priority first)
    const sortedQueue = queueEntries.sort((a, b) => b.priority - a.priority)
    
    for (const queueEntry of sortedQueue) {
      if (usedPlayers.has(queueEntry.playerId)) continue
      
      const playerProfile = profiles.get(queueEntry.playerId)
      if (!playerProfile) continue
      
      const match = this.findMatchForPlayer(queueEntry, playerProfile, sortedQueue, profiles, config, usedPlayers)
      if (match) {
        matches.push(match)
        match.players.forEach(p => usedPlayers.add(p.playerId))
      }
    }
    
    return matches
  }

  private findMatchForPlayer(
    queueEntry: MatchmakingQueue,
    playerProfile: PlayerSkillProfile,
    queueEntries: MatchmakingQueue[],
    profiles: Map<string, PlayerSkillProfile>,
    config: MatchmakingConfig,
    usedPlayers: Set<string>
  ): MatchResult | null {
    const candidates: PlayerSkillProfile[] = [playerProfile]
    const skillTolerance = queueEntry.preferences.skillTolerance
    
    for (const otherEntry of queueEntries) {
      if (usedPlayers.has(otherEntry.playerId)) continue
      if (otherEntry.playerId === queueEntry.playerId) continue
      
      const otherProfile = profiles.get(otherEntry.playerId)
      if (!otherProfile) continue
      
      // Check skill compatibility
      const skillDiff = Math.abs(playerProfile.skillRating - otherProfile.skillRating)
      const maxSkillDiff = playerProfile.skillRating * skillTolerance
      
      if (skillDiff <= maxSkillDiff) {
        candidates.push(otherProfile)
        
        if (candidates.length >= config.maxPlayersPerMatch) {
          break
        }
      }
    }
    
    if (candidates.length >= config.minPlayersPerMatch) {
      return this.createMatch(candidates, config)
    }
    
    return null
  }

  private createMatch(players: PlayerSkillProfile[], config: MatchmakingConfig): MatchResult {
    const averageSkillRating = players.reduce((sum, p) => sum + p.skillRating, 0) / players.length
    const skillVariance = this.calculateSkillVariance(players)
    
    return {
      matchId: `match_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      players,
      averageSkillRating,
      skillVariance,
      estimatedDuration: this.estimateMatchDuration(averageSkillRating),
      difficulty: this.determineDifficulty(averageSkillRating),
      questId: this.selectQuest(averageSkillRating),
      createdAt: Date.now(),
      status: 'pending'
    }
  }

  private calculateSkillVariance(players: PlayerSkillProfile[]): number {
    const average = players.reduce((sum, p) => sum + p.skillRating, 0) / players.length
    const variance = players.reduce((sum, p) => sum + Math.pow(p.skillRating - average, 2), 0) / players.length
    return Math.sqrt(variance)
  }

  private estimateMatchDuration(averageSkillRating: number): number {
    // Higher skill = longer matches (more challenging)
    return 300000 + (averageSkillRating - 1000) * 100 // Base 5 minutes + skill factor
  }

  private determineDifficulty(averageSkillRating: number): string {
    if (averageSkillRating < 800) return 'easy'
    if (averageSkillRating < 1200) return 'medium'
    if (averageSkillRating < 1600) return 'hard'
    return 'expert'
  }

  private selectQuest(averageSkillRating: number): string {
    // Select quest based on skill rating
    const quests = ['quest_001', 'quest_002', 'quest_003', 'quest_004']
    const index = Math.floor((averageSkillRating - 500) / 500) % quests.length
    return quests[Math.max(0, index)]
  }
}

class QueueManager {
  // Queue management utilities
  calculateQueuePosition(playerId: string, queue: Map<string, MatchmakingQueue>): number {
    const sortedQueue = Array.from(queue.values()).sort((a, b) => b.priority - a.priority)
    return sortedQueue.findIndex(entry => entry.playerId === playerId) + 1
  }

  estimateWaitTime(playerId: string, queue: Map<string, MatchmakingQueue>): number {
    const position = this.calculateQueuePosition(playerId, queue)
    const baseTime = 30000 // 30 seconds base
    return baseTime + (position * 10000) // 10 seconds per position
  }
}
