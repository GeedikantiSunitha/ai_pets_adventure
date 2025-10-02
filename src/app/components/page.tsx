'use client'

import React, { useState } from 'react'
import { 
  Button, 
  Card, 
  CardHeader, 
  CardBody, 
  CardFooter,
  Modal,
  ModalFooter,
  Input,
  Textarea,
  Loading,
  Badge,
  PullToRefresh,
  ProgressiveDisclosure,
  CollapsibleSection,
  ShowMore,
  WorldQuestNavigator,
  World,
  Quest,
  QuestBoard,
  SocialFeed
} from '@/ui/components'

export default function ComponentsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [textareaValue, setTextareaValue] = useState('')
  const [showLoading, setShowLoading] = useState(false)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const [selectedWorld, setSelectedWorld] = useState<World | null>(null)
  const [selectedQuest, setSelectedQuest] = useState<Quest | null>(null)

  const handleRefresh = async () => {
    await new Promise(resolve => setTimeout(resolve, 1500))
    setLastRefresh(new Date())
  }

  // Sample worlds data
  const sampleWorlds: World[] = [
    {
      id: 'home',
      name: 'Home Base',
      description: 'Your cozy home base where adventures begin',
      icon: '🏠',
      difficulty: 'easy',
      unlocked: true,
      progress: 100
    },
    {
      id: 'forest',
      name: 'Mystic Forest',
      description: 'Ancient trees hide magical secrets',
      icon: '🌲',
      difficulty: 'medium',
      unlocked: true,
      progress: 65
    },
    {
      id: 'caves',
      name: 'Crystal Caverns',
      description: 'Deep underground crystal caves full of puzzles',
      icon: '💎',
      difficulty: 'hard',
      unlocked: true,
      progress: 30
    },
    {
      id: 'sky',
      name: 'Sky Islands',
      description: 'Floating islands in the clouds',
      icon: '☁️',
      difficulty: 'expert',
      unlocked: false,
      progress: 0
    }
  ]

  // Sample quests data
  const sampleQuests: Quest[] = [
    {
      id: 'tutorial',
      title: 'Welcome to Adventure',
      description: 'Learn the basics of gameplay and pet interaction',
      worldId: 'home',
      difficulty: 'easy',
      type: 'story',
      status: 'completed',
      progress: 100,
      rewards: { coins: 100, experience: 50, items: ['Basic Sword'] }
    },
    {
      id: 'forest_quest_1',
      title: 'Lost in the Woods',
      description: 'Find the path through the enchanted forest',
      worldId: 'forest',
      difficulty: 'medium',
      type: 'story',
      status: 'active',
      progress: 45,
      rewards: { coins: 250, experience: 150, items: ['Forest Map', 'Magic Compass'] }
    },
    {
      id: 'daily_challenge',
      title: 'Daily Puzzle Master',
      description: 'Complete 5 puzzles in under 10 minutes',
      worldId: 'caves',
      difficulty: 'hard',
      type: 'daily',
      status: 'available',
      progress: 0,
      rewards: { coins: 500, experience: 300, items: ['Crystal Shard', 'Rare Gem'] }
    },
    {
      id: 'sky_unlock',
      title: 'Reach for the Sky',
      description: 'Unlock the mysterious Sky Islands',
      worldId: 'sky',
      difficulty: 'expert',
      type: 'event',
      status: 'locked',
      progress: 0,
      rewards: { coins: 1000, experience: 500, items: ['Wings', 'Cloud Staff'] }
    }
  ]

  return (
    <div style={{
      padding: '2rem',
      paddingBottom: '80px',
      maxWidth: '1200px',
      margin: '0 auto',
      background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      minHeight: '100vh'
    }}>
      <h1 style={{ 
        fontSize: '2.5rem', 
        fontWeight: 'bold', 
        marginBottom: '1rem',
        textAlign: 'center',
        color: '#111827'
      }}>
        🎨 UI Component Library
      </h1>
      
      <p style={{ 
        textAlign: 'center', 
        color: '#6b7280', 
        marginBottom: '3rem',
        fontSize: '1.125rem'
      }}>
        Comprehensive collection of reusable, accessible UI components
      </p>

      {/* Buttons Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Buttons" subtitle="Interactive button components with multiple variants" />
        <CardBody>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="tertiary">Tertiary</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="success">Success</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Button size="small">Small</Button>
            <Button size="medium">Medium</Button>
            <Button size="large">Large</Button>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Button icon="🎮" iconPosition="left">With Icon</Button>
            <Button icon="➡️" iconPosition="right">Icon Right</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
          
          <Button variant="primary" fullWidth>Full Width Button</Button>
        </CardBody>
      </Card>

      {/* Cards Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Cards" subtitle="Container components with different variants" />
        <CardBody>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            <Card variant="default">
              <CardBody>
                <h3 style={{ margin: '0 0 0.5rem 0' }}>Default Card</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>Simple border style</p>
              </CardBody>
            </Card>
            
            <Card variant="elevated">
              <CardBody>
                <h3 style={{ margin: '0 0 0.5rem 0' }}>Elevated Card</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>With shadow effect</p>
              </CardBody>
            </Card>
            
            <Card variant="outlined">
              <CardBody>
                <h3 style={{ margin: '0 0 0.5rem 0' }}>Outlined Card</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>Prominent border</p>
              </CardBody>
            </Card>
            
            <Card variant="glass">
              <CardBody>
                <h3 style={{ margin: '0 0 0.5rem 0' }}>Glass Card</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>Frosted glass effect</p>
              </CardBody>
            </Card>
          </div>
          
          <div style={{ marginTop: '1.5rem' }}>
            <Card variant="elevated" hoverable clickable>
              <CardBody>
                <h3 style={{ margin: '0 0 0.5rem 0' }}>Interactive Card</h3>
                <p style={{ margin: 0, color: '#6b7280' }}>Hover over me! I'm clickable.</p>
              </CardBody>
            </Card>
          </div>
        </CardBody>
      </Card>

      {/* Modal Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Modal" subtitle="Dialog and popup components" />
        <CardBody>
          <Button onClick={() => setIsModalOpen(true)}>Open Modal</Button>
          
          <Modal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            title="Example Modal"
            size="medium"
          >
            <p>This is a modal dialog component with customizable size, backdrop, and close behavior.</p>
            <p style={{ color: '#6b7280' }}>You can click outside, press Escape, or use the close button to dismiss.</p>
            
            <ModalFooter>
              <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={() => setIsModalOpen(false)}>
                Confirm
              </Button>
            </ModalFooter>
          </Modal>
        </CardBody>
      </Card>

      {/* Inputs Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Inputs" subtitle="Form input components" />
        <CardBody>
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <Input
              label="Username"
              placeholder="Enter your username"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              helperText="Choose a unique username"
            />
            
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              leftIcon="📧"
              required
            />
            
            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              rightIcon="🔒"
              error="Password must be at least 8 characters"
            />
            
            <Input
              label="Disabled Input"
              placeholder="Cannot edit"
              disabled
              value="Disabled value"
            />
            
            <Textarea
              label="Message"
              placeholder="Enter your message..."
              value={textareaValue}
              onChange={(e) => setTextareaValue(e.target.value)}
              rows={4}
              helperText="Maximum 500 characters"
            />
          </div>
        </CardBody>
      </Card>

      {/* Loading Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Loading" subtitle="Loading indicator components" />
        <CardBody>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3rem', alignItems: 'center' }}>
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Spinner (Small)</p>
              <Loading size="small" variant="spinner" />
            </div>
            
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Spinner (Medium)</p>
              <Loading size="medium" variant="spinner" />
            </div>
            
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Spinner (Large)</p>
              <Loading size="large" variant="spinner" />
            </div>
            
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Dots</p>
              <Loading variant="dots" />
            </div>
            
            <div>
              <p style={{ marginBottom: '1rem', fontWeight: 600 }}>Pulse</p>
              <Loading variant="pulse" />
            </div>
          </div>
          
          <div style={{ marginTop: '2rem' }}>
            <Loading variant="spinner" text="Loading data..." />
          </div>
          
          <div style={{ marginTop: '2rem' }}>
            <Button onClick={() => {
              setShowLoading(true)
              setTimeout(() => setShowLoading(false), 2000)
            }}>
              Show Fullscreen Loading
            </Button>
            {showLoading && (
              <Loading 
                fullscreen 
                variant="spinner" 
                text="Processing..." 
              />
            )}
          </div>
        </CardBody>
      </Card>

      {/* Badges Section */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Badges" subtitle="Status and label components" />
        <CardBody>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Badge variant="primary">Primary</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="danger">Danger</Badge>
            <Badge variant="info">Info</Badge>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Badge size="small">Small</Badge>
            <Badge size="medium">Medium</Badge>
            <Badge size="large">Large</Badge>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
            <Badge pill variant="primary">Pill Badge</Badge>
            <Badge pill variant="success">Active</Badge>
            <Badge pill variant="danger">Error</Badge>
          </div>
          
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <Badge dot variant="success">Online</Badge>
            <Badge dot variant="warning">Away</Badge>
            <Badge dot variant="danger">Offline</Badge>
          </div>
        </CardBody>
      </Card>

      {/* World & Quest Navigation */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="World & Quest Navigation" subtitle="Swipe to explore worlds and quests" />
        <CardBody>
          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Navigate Between Worlds</h3>
            <p style={{ marginBottom: '1rem', color: '#6b7280' }}>
              {selectedWorld ? `Selected: ${selectedWorld.name}` : 'Swipe left/right or use arrows'}
            </p>
            <WorldQuestNavigator
              mode="worlds"
              worlds={sampleWorlds}
              onWorldSelect={(world) => setSelectedWorld(world)}
              currentWorldId={selectedWorld?.id}
            />
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem' }}>Navigate Between Quests</h3>
            <p style={{ marginBottom: '1rem', color: '#6b7280' }}>
              {selectedQuest ? `Selected: ${selectedQuest.title}` : 'Swipe left/right or use arrows'}
            </p>
            <WorldQuestNavigator
              mode="quests"
              quests={sampleQuests}
              onQuestSelect={(quest) => setSelectedQuest(quest)}
              currentQuestId={selectedQuest?.id}
            />
          </div>
        </CardBody>
      </Card>

      {/* Quest Board with Pull-to-Refresh */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader 
          title="Quest Board with Pull-to-Refresh" 
          subtitle="Pull down to refresh quest data"
        />
        <CardBody>
          <div style={{ height: '500px', overflow: 'hidden', border: '2px solid #e5e7eb', borderRadius: '12px' }}>
            <PullToRefresh onRefresh={handleRefresh}>
              <QuestBoard 
                onQuestSelect={(quest) => {
                  alert(`Selected quest: ${quest.title}`)
                }}
              />
            </PullToRefresh>
          </div>
          <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280', textAlign: 'center' }}>
            👆 Scroll to top, then pull down to refresh quests
            {lastRefresh && ` • Last refreshed: ${lastRefresh.toLocaleTimeString()}`}
          </p>
        </CardBody>
      </Card>

      {/* Social Feed with Pull-to-Refresh */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader 
          title="Social Feed with Pull-to-Refresh" 
          subtitle="Pull down to refresh social updates"
        />
        <CardBody>
          <div style={{ height: '500px', overflow: 'hidden', border: '2px solid #e5e7eb', borderRadius: '12px' }}>
            <PullToRefresh onRefresh={handleRefresh}>
              <SocialFeed 
                onPostLike={(postId) => {
                  console.log('Liked post:', postId)
                }}
                onPostComment={(postId) => {
                  alert(`Comment on post: ${postId}`)
                }}
              />
            </PullToRefresh>
          </div>
          <p style={{ marginTop: '1rem', fontSize: '0.875rem', color: '#6b7280', textAlign: 'center' }}>
            👆 Scroll to top, then pull down to refresh feed
            {lastRefresh && ` • Last refreshed: ${lastRefresh.toLocaleTimeString()}`}
          </p>
        </CardBody>
      </Card>

      {/* PWA Navigation Patterns */}
      <Card variant="elevated" style={{ marginBottom: '2rem' }}>
        <CardHeader title="PWA Navigation Patterns" subtitle="Progressive disclosure components" />
        <CardBody>

          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Progressive Disclosure</h3>
            
            <ProgressiveDisclosure summary="Click to show more details" variant="card">
              <p>This content is hidden by default and revealed when needed.</p>
              <p>Perfect for keeping interfaces clean while providing access to advanced features.</p>
            </ProgressiveDisclosure>
          </div>

          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '1rem' }}>Collapsible Sections</h3>
            
            <CollapsibleSection title="Quest Details" badge="3" defaultOpen>
              <p>• Complete 5 puzzles in the Crystal Caverns</p>
              <p>• Find the ancient artifact</p>
              <p>• Defeat the guardian boss</p>
            </CollapsibleSection>
            
            <CollapsibleSection title="Rewards" badge="New">
              <p>💰 500 coins</p>
              <p>⭐ 1000 experience points</p>
              <p>🎁 Legendary pet accessory</p>
            </CollapsibleSection>
          </div>

          <div>
            <h3 style={{ marginBottom: '1rem' }}>Show More / Show Less</h3>
            
            <ShowMore maxHeight={100}>
              <p>This is a long text that will be truncated initially...</p>
              <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
              <p>Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.</p>
              <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco.</p>
              <p>Duis aute irure dolor in reprehenderit in voluptate velit.</p>
              <p>Excepteur sint occaecat cupidatat non proident sunt in culpa.</p>
            </ShowMore>
          </div>
        </CardBody>
      </Card>

      {/* Component Summary */}
      <Card variant="glass" style={{ marginBottom: '2rem' }}>
        <CardHeader title="Component Library Summary" />
        <CardBody>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Button</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>6 variants, 3 sizes, icons, loading, dark mode</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Card</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>4 variants, header/body/footer, hover effects</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Modal</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>4 sizes, backdrop, keyboard support</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Input</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Text, textarea, icons, validation</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Loading</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>3 variants, 3 sizes, fullscreen, dark mode</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Badge</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>6 variants, 3 sizes, pill, dot, responsive</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Pull to Refresh</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Touch-based refresh, visual feedback</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Progressive Disclosure</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Collapsible sections, show more/less</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ World/Quest Navigator</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Swipe between worlds and quests</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Quest Board</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Quest list with filters and pull-to-refresh</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 0.5rem 0', color: '#667eea' }}>✅ Social Feed</h4>
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>Community feed with pull-to-refresh</p>
            </div>
          </div>
        </CardBody>
        <CardFooter>
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>
            Total: 11 components - All responsive, accessible, support dark mode, and mobile-optimized
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

