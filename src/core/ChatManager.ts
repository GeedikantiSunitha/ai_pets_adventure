import { EventManager } from './EventManager'

export interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  content: string
  timestamp: number
  type: 'text' | 'system' | 'ai' | 'command'
  channel: 'global' | 'room' | 'private' | 'party'
  roomId?: string
  recipientId?: string
  metadata?: ChatMessageMetadata
}

export interface ChatMessageMetadata {
  sentiment?: SentimentAnalysis
  moderation?: ModerationResult
  aiResponse?: AIResponse
  flags?: MessageFlags
  reactions?: MessageReaction[]
  edited?: boolean
  editHistory?: string[]
}

export interface SentimentAnalysis {
  score: number // -1 to 1
  magnitude: number // 0 to 1
  label: 'positive' | 'negative' | 'neutral' | 'mixed'
  emotions: EmotionScores
  confidence: number
}

export interface EmotionScores {
  joy: number
  sadness: number
  anger: number
  fear: number
  surprise: number
  disgust: number
}

export interface ModerationResult {
  isApproved: boolean
  confidence: number
  categories: ModerationCategory[]
  action: 'approve' | 'warn' | 'block' | 'delete'
  reason?: string
  suggestedAction?: string
}

export interface ModerationCategory {
  name: string
  confidence: number
  severity: 'low' | 'medium' | 'high'
}

export interface AIResponse {
  shouldRespond: boolean
  response?: string
  confidence: number
  context: string
  intent: 'question' | 'greeting' | 'help' | 'complaint' | 'compliment' | 'other'
}

export interface MessageFlags {
  isSpam: boolean
  isToxic: boolean
  isInappropriate: boolean
  isOffensive: boolean
  isPromotional: boolean
  isPersonalInfo: boolean
}

export interface MessageReaction {
  emoji: string
  userId: string
  timestamp: number
}

export interface ChatConfig {
  enableAIMonitoring: boolean
  enableSentimentAnalysis: boolean
  enableAutoResponses: boolean
  enableContentModeration: boolean
  enableChatHistory: boolean
  maxMessageLength: number
  maxMessagesPerMinute: number
  moderationThreshold: number
  sentimentThreshold: number
  autoResponseThreshold: number
  enableLogging: boolean
  enableReactions: boolean
  enableEditing: boolean
  enableDeletion: boolean
  maxHistorySize: number
  persistenceEnabled: boolean
}

export interface ChatStats {
  totalMessages: number
  messagesPerMinute: number
  averageSentiment: number
  moderationActions: number
  aiResponses: number
  activeUsers: number
  spamDetected: number
  toxicMessages: number
  lastActivity: number
  channels: Map<string, number>
}

export interface ChatChannel {
  id: string
  name: string
  type: 'global' | 'room' | 'private' | 'party'
  participants: Set<string>
  messageHistory: ChatMessage[]
  settings: ChannelSettings
  createdAt: number
  lastActivity: number
}

export interface ChannelSettings {
  allowAIResponses: boolean
  allowReactions: boolean
  allowEditing: boolean
  allowDeletion: boolean
  moderationLevel: 'low' | 'medium' | 'high'
  maxParticipants: number
  isPrivate: boolean
  requireApproval: boolean
}

export class ChatManager {
  private static instance: ChatManager
  private eventManager: EventManager
  private config: ChatConfig
  private stats: ChatStats
  private isInitialized: boolean = false
  
  // Chat data
  private channels: Map<string, ChatChannel> = new Map()
  private messageHistory: ChatMessage[] = []
  private activeUsers: Set<string> = new Set()
  private userMessageCounts: Map<string, number> = new Map()
  private userLastMessageTime: Map<string, number> = new Map()
  
  // AI processing
  private aiProcessor: AIProcessor
  private sentimentAnalyzer: SentimentAnalyzer
  private contentModerator: ContentModerator
  private autoResponder: AutoResponder
  
  // Timers
  private statsTimer: NodeJS.Timeout | null = null
  private cleanupTimer: NodeJS.Timeout | null = null

  constructor(eventManager: EventManager) {
    this.eventManager = eventManager
    this.config = this.getDefaultConfig()
    this.stats = this.getDefaultStats()
    this.aiProcessor = new AIProcessor()
    this.sentimentAnalyzer = new SentimentAnalyzer()
    this.contentModerator = new ContentModerator()
    this.autoResponder = new AutoResponder()
    
    this.initializeChatManager()
  }

  public static getInstance(eventManager?: EventManager): ChatManager {
    if (!ChatManager.instance) {
      if (!eventManager) {
        throw new Error('EventManager required for first ChatManager instantiation')
      }
      ChatManager.instance = new ChatManager(eventManager)
    }
    return ChatManager.instance
  }

  private getDefaultConfig(): ChatConfig {
    return {
      enableAIMonitoring: true,
      enableSentimentAnalysis: true,
      enableAutoResponses: true,
      enableContentModeration: true,
      enableChatHistory: true,
      maxMessageLength: 500,
      maxMessagesPerMinute: 10,
      moderationThreshold: 0.7,
      sentimentThreshold: 0.5,
      autoResponseThreshold: 0.8,
      enableLogging: true,
      enableReactions: true,
      enableEditing: true,
      enableDeletion: true,
      maxHistorySize: 1000,
      persistenceEnabled: true
    }
  }

  private getDefaultStats(): ChatStats {
    return {
      totalMessages: 0,
      messagesPerMinute: 0,
      averageSentiment: 0,
      moderationActions: 0,
      aiResponses: 0,
      activeUsers: 0,
      spamDetected: 0,
      toxicMessages: 0,
      lastActivity: 0,
      channels: new Map()
    }
  }

  private async initializeChatManager(): Promise<void> {
    try {
      this.setupEventListeners()
      this.createDefaultChannels()
      this.startStatsTimer()
      this.startCleanupTimer()
      
      this.log('Chat Manager initialized', 'info')
      
      this.eventManager.emit('chat-manager:initialized', {
        config: this.config,
        timestamp: Date.now()
      })

      this.isInitialized = true
    } catch (error) {
      this.log(`Chat Manager initialization failed: ${error}`, 'error')
      this.eventManager.emit('chat-manager:error', {
        error: error,
        timestamp: Date.now()
      })
    }
  }

  private setupEventListeners(): void {
    // Network events
    this.eventManager.on('webrtc:data:received', (data) => {
      this.handleNetworkMessage(data)
    })

    this.eventManager.on('websocket-fallback:message:received', (data) => {
      this.handleNetworkMessage(data)
    })

    // Room events
    this.eventManager.on('room-manager:player-joined', (data) => {
      this.handlePlayerJoined(data)
    })

    this.eventManager.on('room-manager:player-left', (data) => {
      this.handlePlayerLeft(data)
    })
  }

  private createDefaultChannels(): void {
    // Global channel
    this.createChannel('global', 'Global Chat', 'global', {
      allowAIResponses: true,
      allowReactions: true,
      allowEditing: true,
      allowDeletion: false,
      moderationLevel: 'high',
      maxParticipants: 1000,
      isPrivate: false,
      requireApproval: false
    })
  }

  public async sendMessage(message: Omit<ChatMessage, 'id' | 'timestamp' | 'metadata'>): Promise<boolean> {
    try {
      // Validate message
      if (!this.validateMessage(message)) {
        return false
      }

      // Check rate limiting
      if (!this.checkRateLimit(message.senderId)) {
        this.log(`Rate limit exceeded for user ${message.senderId}`, 'warn')
        return false
      }

      // Create full message
      const fullMessage: ChatMessage = {
        ...message,
        id: this.generateMessageId(),
        timestamp: Date.now(),
        metadata: {}
      }

      // Process with AI if enabled
      if (this.config.enableAIMonitoring) {
        await this.processMessageWithAI(fullMessage)
      }

      // Check if message should be sent
      if (fullMessage.metadata?.moderation?.action === 'block' || 
          fullMessage.metadata?.moderation?.action === 'delete') {
        this.log(`Message blocked: ${fullMessage.content}`, 'warn')
        this.stats.moderationActions++
        return false
      }

      // Add to channel
      const channel = this.channels.get(message.channel)
      if (channel) {
        channel.messageHistory.push(fullMessage)
        channel.lastActivity = Date.now()
        
        // Limit history size
        if (channel.messageHistory.length > this.config.maxHistorySize) {
          channel.messageHistory.shift()
        }
      }

      // Add to global history
      this.messageHistory.push(fullMessage)
      if (this.messageHistory.length > this.config.maxHistorySize) {
        this.messageHistory.shift()
      }

      // Update stats
      this.updateStats(fullMessage)
      this.activeUsers.add(message.senderId)

      // Emit message event
      this.eventManager.emit('chat-manager:message-sent', {
        message: fullMessage,
        timestamp: Date.now()
      })

      this.log(`Message sent: ${message.senderName}: ${message.content}`, 'debug')
      return true
    } catch (error) {
      this.log(`Failed to send message: ${error}`, 'error')
      return false
    }
  }

  private async processMessageWithAI(message: ChatMessage): Promise<void> {
    try {
      // Sentiment Analysis
      if (this.config.enableSentimentAnalysis) {
        const sentiment = await this.sentimentAnalyzer.analyze(message.content)
        message.metadata!.sentiment = sentiment
      }

      // Content Moderation
      if (this.config.enableContentModeration) {
        const moderation = await this.contentModerator.moderate(message.content)
        message.metadata!.moderation = moderation
      }

      // AI Response Generation
      if (this.config.enableAutoResponses) {
        const aiResponse = await this.autoResponder.generateResponse(message)
        message.metadata!.aiResponse = aiResponse
      }

      // Message Flags
      message.metadata!.flags = this.analyzeMessageFlags(message)
    } catch (error) {
      this.log(`AI processing failed: ${error}`, 'error')
    }
  }

  private validateMessage(message: Omit<ChatMessage, 'id' | 'timestamp' | 'metadata'>): boolean {
    if (!message.content || message.content.trim().length === 0) {
      return false
    }

    if (message.content.length > this.config.maxMessageLength) {
      return false
    }

    if (!message.senderId || !message.senderName) {
      return false
    }

    if (!this.channels.has(message.channel)) {
      return false
    }

    return true
  }

  private checkRateLimit(userId: string): boolean {
    const now = Date.now()
    const lastMessageTime = this.userLastMessageTime.get(userId) || 0
    const timeDiff = now - lastMessageTime

    if (timeDiff < 60000) { // 1 minute
      const messageCount = this.userMessageCounts.get(userId) || 0
      if (messageCount >= this.config.maxMessagesPerMinute) {
        return false
      }
      this.userMessageCounts.set(userId, messageCount + 1)
    } else {
      this.userMessageCounts.set(userId, 1)
    }

    this.userLastMessageTime.set(userId, now)
    return true
  }

  private analyzeMessageFlags(message: ChatMessage): MessageFlags {
    const content = message.content.toLowerCase()
    
    return {
      isSpam: this.detectSpam(content),
      isToxic: this.detectToxicity(content),
      isInappropriate: this.detectInappropriate(content),
      isOffensive: this.detectOffensive(content),
      isPromotional: this.detectPromotional(content),
      isPersonalInfo: this.detectPersonalInfo(content)
    }
  }

  private detectSpam(content: string): boolean {
    // Simple spam detection
    const spamPatterns = [
      /(.)\1{4,}/, // Repeated characters
      /https?:\/\/\S+/gi, // URLs
      /(buy|sell|free|offer|deal|discount)/gi, // Promotional words
      /(follow|subscribe|like|share)/gi // Social media spam
    ]
    
    return spamPatterns.some(pattern => pattern.test(content))
  }

  private detectToxicity(content: string): boolean {
    const toxicWords = [
      'hate', 'stupid', 'idiot', 'moron', 'dumb', 'ugly', 'fat', 'loser'
    ]
    
    return toxicWords.some(word => content.includes(word))
  }

  private detectInappropriate(content: string): boolean {
    const inappropriateWords = [
      'damn', 'hell', 'crap', 'suck', 'sucks'
    ]
    
    return inappropriateWords.some(word => content.includes(word))
  }

  private detectOffensive(content: string): boolean {
    const offensiveWords = [
      'kill', 'die', 'death', 'murder', 'suicide'
    ]
    
    return offensiveWords.some(word => content.includes(word))
  }

  private detectPromotional(content: string): boolean {
    const promotionalWords = [
      'buy', 'sell', 'free', 'offer', 'deal', 'discount', 'promo', 'sale'
    ]
    
    return promotionalWords.some(word => content.includes(word))
  }

  private detectPersonalInfo(content: string): boolean {
    const personalInfoPatterns = [
      /\b\d{3}-\d{2}-\d{4}\b/, // SSN
      /\b\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\b/, // Credit card
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/, // Email
      /\b\d{3}-\d{3}-\d{4}\b/ // Phone
    ]
    
    return personalInfoPatterns.some(pattern => pattern.test(content))
  }

  public createChannel(id: string, name: string, type: 'global' | 'room' | 'private' | 'party', settings: ChannelSettings): boolean {
    try {
      if (this.channels.has(id)) {
        return false
      }

      const channel: ChatChannel = {
        id,
        name,
        type,
        participants: new Set(),
        messageHistory: [],
        settings,
        createdAt: Date.now(),
        lastActivity: Date.now()
      }

      this.channels.set(id, channel)
      this.stats.channels.set(id, 0)

      this.log(`Channel created: ${name} (${type})`, 'info')
      
      this.eventManager.emit('chat-manager:channel-created', {
        channel,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to create channel: ${error}`, 'error')
      return false
    }
  }

  public joinChannel(channelId: string, userId: string): boolean {
    try {
      const channel = this.channels.get(channelId)
      if (!channel) {
        return false
      }

      if (channel.participants.size >= channel.settings.maxParticipants) {
        return false
      }

      channel.participants.add(userId)
      channel.lastActivity = Date.now()

      this.log(`User ${userId} joined channel ${channelId}`, 'info')
      
      this.eventManager.emit('chat-manager:user-joined-channel', {
        channelId,
        userId,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to join channel: ${error}`, 'error')
      return false
    }
  }

  public leaveChannel(channelId: string, userId: string): boolean {
    try {
      const channel = this.channels.get(channelId)
      if (!channel) {
        return false
      }

      channel.participants.delete(userId)
      channel.lastActivity = Date.now()

      this.log(`User ${userId} left channel ${channelId}`, 'info')
      
      this.eventManager.emit('chat-manager:user-left-channel', {
        channelId,
        userId,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to leave channel: ${error}`, 'error')
      return false
    }
  }

  public addReaction(messageId: string, userId: string, emoji: string): boolean {
    try {
      const message = this.findMessage(messageId)
      if (!message) {
        return false
      }

      if (!message.metadata) {
        message.metadata = {}
      }

      if (!message.metadata.reactions) {
        message.metadata.reactions = []
      }

      // Remove existing reaction from this user
      message.metadata.reactions = message.metadata.reactions.filter(
        r => r.userId !== userId
      )

      // Add new reaction
      message.metadata.reactions.push({
        emoji,
        userId,
        timestamp: Date.now()
      })

      this.log(`Reaction added: ${emoji} by ${userId}`, 'debug')
      
      this.eventManager.emit('chat-manager:reaction-added', {
        messageId,
        userId,
        emoji,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to add reaction: ${error}`, 'error')
      return false
    }
  }

  public editMessage(messageId: string, userId: string, newContent: string): boolean {
    try {
      const message = this.findMessage(messageId)
      if (!message) {
        return false
      }

      if (message.senderId !== userId) {
        return false
      }

      if (!this.config.enableEditing) {
        return false
      }

      // Store edit history
      if (!message.metadata) {
        message.metadata = {}
      }

      if (!message.metadata.editHistory) {
        message.metadata.editHistory = []
      }

      message.metadata.editHistory.push(message.content)
      message.content = newContent
      message.metadata.edited = true

      this.log(`Message edited: ${messageId}`, 'debug')
      
      this.eventManager.emit('chat-manager:message-edited', {
        messageId,
        userId,
        newContent,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to edit message: ${error}`, 'error')
      return false
    }
  }

  public deleteMessage(messageId: string, userId: string): boolean {
    try {
      const message = this.findMessage(messageId)
      if (!message) {
        return false
      }

      if (message.senderId !== userId && !this.isModerator(userId)) {
        return false
      }

      if (!this.config.enableDeletion) {
        return false
      }

      // Remove from channel history
      const channel = this.channels.get(message.channel)
      if (channel) {
        const index = channel.messageHistory.findIndex(m => m.id === messageId)
        if (index !== -1) {
          channel.messageHistory.splice(index, 1)
        }
      }

      // Remove from global history
      const globalIndex = this.messageHistory.findIndex(m => m.id === messageId)
      if (globalIndex !== -1) {
        this.messageHistory.splice(globalIndex, 1)
      }

      this.log(`Message deleted: ${messageId}`, 'debug')
      
      this.eventManager.emit('chat-manager:message-deleted', {
        messageId,
        userId,
        timestamp: Date.now()
      })

      return true
    } catch (error) {
      this.log(`Failed to delete message: ${error}`, 'error')
      return false
    }
  }

  private findMessage(messageId: string): ChatMessage | null {
    // Search in all channels
    for (const channel of this.channels.values()) {
      const message = channel.messageHistory.find(m => m.id === messageId)
      if (message) {
        return message
      }
    }
    return null
  }

  private isModerator(userId: string): boolean {
    // Simple moderator check - in real implementation, this would check user roles
    return userId === 'admin' || userId === 'moderator'
  }

  private handleNetworkMessage(data: any): void {
    try {
      if (data.type === 'chat-message') {
        this.processReceivedMessage(data.payload)
      }
    } catch (error) {
      this.log(`Failed to process network message: ${error}`, 'error')
    }
  }

  private processReceivedMessage(message: ChatMessage): void {
    try {
      // Add to appropriate channel
      const channel = this.channels.get(message.channel)
      if (channel) {
        channel.messageHistory.push(message)
        channel.lastActivity = Date.now()
      }

      // Update stats
      this.updateStats(message)
      this.activeUsers.add(message.senderId)

      this.eventManager.emit('chat-manager:message-received', {
        message,
        timestamp: Date.now()
      })
    } catch (error) {
      this.log(`Failed to process received message: ${error}`, 'error')
    }
  }

  private handlePlayerJoined(data: any): void {
    const { roomId, playerInfo } = data
    const channelId = `room_${roomId}`
    
    // Create room channel if it doesn't exist
    if (!this.channels.has(channelId)) {
      this.createChannel(channelId, `Room ${roomId}`, 'room', {
        allowAIResponses: true,
        allowReactions: true,
        allowEditing: true,
        allowDeletion: true,
        moderationLevel: 'medium',
        maxParticipants: 8,
        isPrivate: false,
        requireApproval: false
      })
    }

    // Join player to room channel
    this.joinChannel(channelId, playerInfo.playerId)
  }

  private handlePlayerLeft(data: any): void {
    const { roomId, playerId } = data
    const channelId = `room_${roomId}`
    
    this.leaveChannel(channelId, playerId)
  }

  private updateStats(message: ChatMessage): void {
    this.stats.totalMessages++
    this.stats.lastActivity = Date.now()

    // Update channel stats
    const channelCount = this.stats.channels.get(message.channel) || 0
    this.stats.channels.set(message.channel, channelCount + 1)

    // Update sentiment stats
    if (message.metadata?.sentiment) {
      this.stats.averageSentiment = 
        (this.stats.averageSentiment + message.metadata.sentiment.score) / 2
    }

    // Update moderation stats
    if (message.metadata?.moderation?.action !== 'approve') {
      this.stats.moderationActions++
    }

    if (message.metadata?.flags?.isToxic) {
      this.stats.toxicMessages++
    }

    if (message.metadata?.flags?.isSpam) {
      this.stats.spamDetected++
    }

    if (message.metadata?.aiResponse?.shouldRespond) {
      this.stats.aiResponses++
    }
  }

  private startStatsTimer(): void {
    this.statsTimer = setInterval(() => {
      this.updateStatsMetrics()
    }, 60000) // Update every minute
  }

  private stopStatsTimer(): void {
    if (this.statsTimer) {
      clearInterval(this.statsTimer)
      this.statsTimer = null
    }
  }

  private updateStatsMetrics(): void {
    this.stats.activeUsers = this.activeUsers.size
    this.stats.messagesPerMinute = this.calculateMessagesPerMinute()
  }

  private calculateMessagesPerMinute(): number {
    const now = Date.now()
    const oneMinuteAgo = now - 60000
    const recentMessages = this.messageHistory.filter(m => m.timestamp > oneMinuteAgo)
    return recentMessages.length
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.performCleanup()
    }, 300000) // Clean up every 5 minutes
  }

  private stopCleanupTimer(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
  }

  private performCleanup(): void {
    const now = Date.now()
    const oneHourAgo = now - 3600000

    // Clean up old messages
    this.messageHistory = this.messageHistory.filter(m => m.timestamp > oneHourAgo)

    // Clean up channel histories
    for (const channel of this.channels.values()) {
      channel.messageHistory = channel.messageHistory.filter(m => m.timestamp > oneHourAgo)
    }

    // Clean up inactive users
    for (const userId of this.activeUsers) {
      const lastMessageTime = this.userLastMessageTime.get(userId) || 0
      if (now - lastMessageTime > 1800000) { // 30 minutes
        this.activeUsers.delete(userId)
      }
    }

    this.log('Chat cleanup performed', 'debug')
  }

  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  public getChannel(channelId: string): ChatChannel | undefined {
    return this.channels.get(channelId)
  }

  public getAllChannels(): ChatChannel[] {
    return Array.from(this.channels.values())
  }

  public getChannelMessages(channelId: string): ChatMessage[] {
    const channel = this.channels.get(channelId)
    return channel ? channel.messageHistory : []
  }

  public getMessageHistory(): ChatMessage[] {
    return [...this.messageHistory]
  }

  public getStats(): ChatStats {
    return { ...this.stats }
  }

  public getActiveUsers(): string[] {
    return Array.from(this.activeUsers)
  }

  public updateConfig(newConfig: Partial<ChatConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.log('Chat configuration updated', 'info')
  }

  private log(message: string, level: 'info' | 'warn' | 'error' | 'debug'): void {
    if (this.config.enableLogging) {
      console[level](`[ChatManager] ${message}`)
    }
  }

  public destroy(): void {
    this.stopStatsTimer()
    this.stopCleanupTimer()
    
    this.channels.clear()
    this.messageHistory = []
    this.activeUsers.clear()
    this.userMessageCounts.clear()
    this.userLastMessageTime.clear()
    this.stats = this.getDefaultStats()
    this.isInitialized = false
    
    this.log('Chat Manager destroyed', 'info')
  }
}

// AI Processing Classes
class AIProcessor {
  async processMessage(message: ChatMessage): Promise<void> {
    // Placeholder for AI processing
  }
}

class SentimentAnalyzer {
  async analyze(content: string): Promise<SentimentAnalysis> {
    // Simple sentiment analysis - in real implementation, use ML model
    const positiveWords = ['good', 'great', 'awesome', 'amazing', 'love', 'happy', 'excited']
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'sad', 'angry', 'disappointed']
    
    const words = content.toLowerCase().split(/\s+/)
    let positiveCount = 0
    let negativeCount = 0
    
    words.forEach(word => {
      if (positiveWords.includes(word)) positiveCount++
      if (negativeWords.includes(word)) negativeCount++
    })
    
    const totalWords = words.length
    const score = totalWords > 0 ? (positiveCount - negativeCount) / totalWords : 0
    
    return {
      score: Math.max(-1, Math.min(1, score)),
      magnitude: Math.abs(score),
      label: score > 0.1 ? 'positive' : score < -0.1 ? 'negative' : 'neutral',
      emotions: {
        joy: Math.max(0, score),
        sadness: Math.max(0, -score),
        anger: Math.max(0, -score * 0.5),
        fear: Math.max(0, -score * 0.3),
        surprise: Math.abs(score) * 0.2,
        disgust: Math.max(0, -score * 0.4)
      },
      confidence: Math.min(1, Math.abs(score) + 0.3)
    }
  }
}

class ContentModerator {
  async moderate(content: string): Promise<ModerationResult> {
    // Simple content moderation - in real implementation, use ML model
    const inappropriateWords = ['damn', 'hell', 'crap', 'stupid', 'idiot']
    const toxicWords = ['hate', 'kill', 'die', 'murder']
    
    const words = content.toLowerCase().split(/\s+/)
    const inappropriateCount = words.filter(word => inappropriateWords.includes(word)).length
    const toxicCount = words.filter(word => toxicWords.includes(word)).length
    
    let action: 'approve' | 'warn' | 'block' | 'delete' = 'approve'
    let confidence = 0
    const categories: ModerationCategory[] = []
    
    if (toxicCount > 0) {
      action = 'block'
      confidence = 0.9
      categories.push({
        name: 'toxicity',
        confidence: 0.9,
        severity: 'high'
      })
    } else if (inappropriateCount > 0) {
      action = 'warn'
      confidence = 0.7
      categories.push({
        name: 'inappropriate',
        confidence: 0.7,
        severity: 'medium'
      })
    }
    
    return {
      isApproved: action === 'approve',
      confidence,
      categories,
      action,
      reason: action !== 'approve' ? 'Content violates community guidelines' : undefined
    }
  }
}

class AutoResponder {
  async generateResponse(message: ChatMessage): Promise<AIResponse> {
    // Simple auto-response logic - in real implementation, use LLM
    const content = message.content.toLowerCase()
    
    let shouldRespond = false
    let response = ''
    let intent: 'question' | 'greeting' | 'help' | 'complaint' | 'compliment' | 'other' = 'other'
    
    if (content.includes('hello') || content.includes('hi') || content.includes('hey')) {
      shouldRespond = true
      response = 'Hello! Welcome to the game! How can I help you today?'
      intent = 'greeting'
    } else if (content.includes('help') || content.includes('?')) {
      shouldRespond = true
      response = 'I\'m here to help! You can ask me about game mechanics, quests, or anything else.'
      intent = 'help'
    } else if (content.includes('thank') || content.includes('thanks')) {
      shouldRespond = true
      response = 'You\'re welcome! Happy to help!'
      intent = 'compliment'
    }
    
    return {
      shouldRespond,
      response,
      confidence: shouldRespond ? 0.8 : 0.1,
      context: message.content,
      intent
    }
  }
}
