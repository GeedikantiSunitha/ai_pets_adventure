'use client'

import React, { useState, ReactNode } from 'react'
import './ProgressiveDisclosure.css'

export interface ProgressiveDisclosureProps {
  summary: string | ReactNode
  children: ReactNode
  defaultOpen?: boolean
  variant?: 'default' | 'card' | 'minimal'
  icon?: ReactNode
}

export const ProgressiveDisclosure: React.FC<ProgressiveDisclosureProps> = ({
  summary,
  children,
  defaultOpen = false,
  variant = 'default',
  icon
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className={`progressive-disclosure progressive-disclosure--${variant}`}>
      <button
        className={`progressive-disclosure__trigger ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
      >
        {icon && (
          <span className="progressive-disclosure__icon">
            {icon}
          </span>
        )}
        <span className="progressive-disclosure__summary">{summary}</span>
        <svg 
          className="progressive-disclosure__chevron"
          width="20" 
          height="20" 
          viewBox="0 0 20 20" 
          fill="none" 
          stroke="currentColor"
        >
          <path d="M6 8l4 4 4-4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div 
        className={`progressive-disclosure__content ${isOpen ? 'open' : ''}`}
        aria-hidden={!isOpen}
      >
        <div className="progressive-disclosure__inner">
          {children}
        </div>
      </div>
    </div>
  )
}

export interface CollapsibleSectionProps {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  badge?: string | number
}

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  children,
  defaultOpen = false,
  badge
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="collapsible-section">
      <button
        className={`collapsible-section__header ${isOpen ? 'open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <h3 className="collapsible-section__title">{title}</h3>
        {badge && (
          <span className="collapsible-section__badge">{badge}</span>
        )}
        <svg 
          className="collapsible-section__chevron"
          width="20" 
          height="20" 
          viewBox="0 0 20 20"
        >
          <path 
            d="M6 8l4 4 4-4" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round" 
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <div className={`collapsible-section__content ${isOpen ? 'open' : ''}`}>
        {children}
      </div>
    </div>
  )
}

export interface ShowMoreProps {
  children: ReactNode
  maxHeight?: number
  buttonText?: string
  buttonTextLess?: string
}

export const ShowMore: React.FC<ShowMoreProps> = ({
  children,
  maxHeight = 200,
  buttonText = 'Show more',
  buttonTextLess = 'Show less'
}) => {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div className="show-more">
      <div 
        className={`show-more__content ${isExpanded ? 'expanded' : ''}`}
        style={{
          maxHeight: isExpanded ? 'none' : `${maxHeight}px`
        }}
      >
        {children}
      </div>

      {!isExpanded && (
        <div className="show-more__fade" />
      )}

      <button
        className="show-more__button"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {isExpanded ? buttonTextLess : buttonText}
        <svg 
          width="16" 
          height="16" 
          viewBox="0 0 16 16"
          style={{
            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
            transition: 'transform 0.2s ease'
          }}
        >
          <path 
            d="M4 6l4 4 4-4" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2" 
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  )
}

