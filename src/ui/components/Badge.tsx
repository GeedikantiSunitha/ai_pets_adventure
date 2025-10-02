'use client'

import React, { HTMLAttributes, ReactNode } from 'react'
import './Badge.css'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'
  size?: 'small' | 'medium' | 'large'
  pill?: boolean
  dot?: boolean
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'primary',
  size = 'medium',
  pill = false,
  dot = false,
  className = '',
  ...props
}) => {
  const badgeClasses = [
    'ui-badge',
    `ui-badge--${variant}`,
    `ui-badge--${size}`,
    pill && 'ui-badge--pill',
    dot && 'ui-badge--dot',
    className
  ].filter(Boolean).join(' ')

  return (
    <span className={badgeClasses} {...props}>
      {dot && <span className="ui-badge__dot-indicator" />}
      {children}
    </span>
  )
}

