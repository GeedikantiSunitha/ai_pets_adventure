/**
 * UI Component Library - Reusable UI Elements
 * 
 * A comprehensive collection of accessible, responsive, and customizable
 * UI components for the AI Pets Adventure application.
 */

// Button Components
export { Button, type ButtonProps, type ButtonVariant, type ButtonSize } from './Button'

// Card Components
export { 
  Card, 
  CardHeader, 
  CardBody, 
  CardFooter,
  type CardProps,
  type CardHeaderProps,
  type CardBodyProps,
  type CardFooterProps
} from './Card'

// Modal Components
export { Modal, ModalFooter, type ModalProps, type ModalFooterProps } from './Modal'

// Input Components
export { Input, Textarea, type InputProps, type TextareaProps } from './Input'

// Loading Components
export { Loading, type LoadingProps } from './Loading'

// Badge Components
export { Badge, type BadgeProps } from './Badge'

// PWA Navigation Pattern Components
export { PullToRefresh, type PullToRefreshProps } from '../PullToRefresh'
export { 
  ProgressiveDisclosure,
  CollapsibleSection,
  ShowMore,
  type ProgressiveDisclosureProps,
  type CollapsibleSectionProps,
  type ShowMoreProps
} from '../ProgressiveDisclosure'
export { 
  WorldQuestNavigator,
  type WorldQuestNavigatorProps,
  type World,
  type Quest
} from '../WorldQuestNavigator'

// Quest and Social UI Components
export { QuestBoard, type QuestBoardProps, type QuestBoardQuest } from '../QuestBoard'
export { SocialFeed, type SocialFeedProps, type SocialPost } from '../SocialFeed'

// Screen Flow Components
export { HomeBase, type HomeBaseProps, type PlayerStats } from '../HomeBase'
export { QuestSelection, type QuestSelectionProps } from '../QuestSelection'
export { 
  GameplayInterface, 
  type GameplayInterfaceProps,
  type ActiveQuest,
  type QuestObjective,
  type PlayerState as GamePlayerState,
  type PetState as GamePetState
} from '../GameplayInterface'
export {
  ResultsScreen,
  type ResultsScreenProps,
  type QuestRewards,
  type RewardItem,
  type ProgressionUpdate
} from '../ResultsScreen'

