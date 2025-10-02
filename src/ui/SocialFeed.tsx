'use client'

import React, { useState, useEffect } from 'react'
import { EventManager } from '@/core/EventManager'
import { ShowMore, ProgressiveDisclosure } from './components'
import './SocialFeed.css'

export interface SocialPost {
  id: string
  author: {
    name: string
    avatar: string
    level: number
  }
  content: string
  type: 'achievement' | 'quest_complete' | 'pet_milestone' | 'world_unlock' | 'general'
  timestamp: number
  likes: number
  comments: number
  isLiked: boolean
}

export interface SocialFeedProps {
  onRefresh?: () => Promise<void>
  onPostLike?: (postId: string) => void
  onPostComment?: (postId: string) => void
}

export const SocialFeed: React.FC<SocialFeedProps> = ({
  onRefresh,
  onPostLike,
  onPostComment
}) => {
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())

  useEffect(() => {
    loadPosts()
  }, [])

  const loadPosts = async () => {
    setIsLoading(true)
    try {
      // Simulate loading social feed
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // Generate sample posts
      const samplePosts: SocialPost[] = [
        {
          id: 'post_1',
          author: { name: 'Alex', avatar: '👨', level: 15 },
          content: 'Just completed the Crystal Caverns quest! That final boss was tough! 💎',
          type: 'quest_complete',
          timestamp: Date.now() - 5 * 60 * 1000, // 5 min ago
          likes: 12,
          comments: 3,
          isLiked: false
        },
        {
          id: 'post_2',
          author: { name: 'Sarah', avatar: '👩', level: 22 },
          content: 'My pet just learned a new trick! So proud! 🐾✨',
          type: 'pet_milestone',
          timestamp: Date.now() - 15 * 60 * 1000, // 15 min ago
          likes: 24,
          comments: 8,
          isLiked: true
        },
        {
          id: 'post_3',
          author: { name: 'Mike', avatar: '👦', level: 10 },
          content: 'Unlocked the Sky Islands! The view is amazing! ☁️🏝️',
          type: 'world_unlock',
          timestamp: Date.now() - 30 * 60 * 1000, // 30 min ago
          likes: 45,
          comments: 15,
          isLiked: false
        },
        {
          id: 'post_4',
          author: { name: 'Emma', avatar: '👧', level: 18 },
          content: 'Achievement unlocked: Puzzle Master! 100 puzzles solved! 🎉',
          type: 'achievement',
          timestamp: Date.now() - 60 * 60 * 1000, // 1 hour ago
          likes: 67,
          comments: 20,
          isLiked: true
        },
        {
          id: 'post_5',
          author: { name: 'Chris', avatar: '👨‍🦰', level: 12 },
          content: 'Anyone want to team up for the weekly challenge? Looking for 2 more players!',
          type: 'general',
          timestamp: Date.now() - 2 * 60 * 60 * 1000, // 2 hours ago
          likes: 8,
          comments: 5,
          isLiked: false
        }
      ]
      
      setPosts(samplePosts)
      setLastUpdate(new Date())
    } catch (error) {
      console.error('Failed to load social feed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleRefresh = async () => {
    await loadPosts()
    if (onRefresh) {
      await onRefresh()
    }
  }

  const handleLike = (postId: string) => {
    setPosts(posts.map(post => 
      post.id === postId 
        ? { ...post, isLiked: !post.isLiked, likes: post.isLiked ? post.likes - 1 : post.likes + 1 }
        : post
    ))
    onPostLike?.(postId)
  }

  const getTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    
    if (seconds < 60) return 'Just now'
    
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  const getPostTypeIcon = (type: string) => {
    switch (type) {
      case 'achievement': return '🏆'
      case 'quest_complete': return '✅'
      case 'pet_milestone': return '🐾'
      case 'world_unlock': return '🌍'
      case 'general': return '💬'
      default: return '📢'
    }
  }

  const getPostTypeBadge = (type: string) => {
    switch (type) {
      case 'achievement': return { text: 'Achievement', color: '#8b5cf6' }
      case 'quest_complete': return { text: 'Quest', color: '#10b981' }
      case 'pet_milestone': return { text: 'Pet', color: '#f59e0b' }
      case 'world_unlock': return { text: 'World', color: '#3b82f6' }
      case 'general': return { text: 'Post', color: '#6b7280' }
      default: return { text: 'Update', color: '#6b7280' }
    }
  }

  return (
    <div className="social-feed">
      {/* Header */}
      <div className="social-feed__header">
        <div>
          <h2 className="social-feed__title">Social Feed</h2>
          <p className="social-feed__subtitle">
            Latest from the community • Updated {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
      </div>

      {/* Feed List */}
      {isLoading ? (
        <div className="social-feed__loading">
          <div className="spinner" />
          <p>Loading feed...</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="social-feed__empty">
          <p>No posts available</p>
        </div>
      ) : (
        <div className="social-feed__list">
          {posts.map(post => {
            const typeBadge = getPostTypeBadge(post.type)
            
            return (
              <div key={post.id} className="social-post">
                {/* Post Header */}
                <div className="post-header">
                  <div className="post-author">
                    <span className="author-avatar">{post.author.avatar}</span>
                    <div className="author-info">
                      <span className="author-name">{post.author.name}</span>
                      <span className="author-level">Level {post.author.level}</span>
                    </div>
                  </div>
                  <div className="post-meta">
                    <span 
                      className="post-type-badge"
                      style={{ background: typeBadge.color }}
                    >
                      {getPostTypeIcon(post.type)} {typeBadge.text}
                    </span>
                    <span className="post-time">{getTimeAgo(post.timestamp)}</span>
                  </div>
                </div>

                {/* Post Content - Show More for long posts */}
                <ShowMore maxHeight={80} buttonText="Read more" buttonTextLess="Show less">
                  <p className="post-content">{post.content}</p>
                </ShowMore>

                {/* Post Actions */}
                <div className="post-actions">
                  <button
                    className={`action-btn ${post.isLiked ? 'active' : ''}`}
                    onClick={() => handleLike(post.id)}
                  >
                    <span className="action-icon">{post.isLiked ? '❤️' : '🤍'}</span>
                    <span className="action-count">{post.likes}</span>
                  </button>
                  
                  <button
                    className="action-btn"
                    onClick={() => onPostComment?.(post.id)}
                  >
                    <span className="action-icon">💬</span>
                    <span className="action-count">{post.comments}</span>
                  </button>
                  
                  <button className="action-btn">
                    <span className="action-icon">↗️</span>
                    <span className="action-text">Share</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

