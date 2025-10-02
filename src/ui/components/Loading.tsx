'use client'

import React from 'react'
import './Loading.css'

export interface LoadingProps {
  size?: 'small' | 'medium' | 'large'
  variant?: 'spinner' | 'dots' | 'pulse'
  fullscreen?: boolean
  text?: string
}

export const Loading: React.FC<LoadingProps> = ({
  size = 'medium',
  variant = 'spinner',
  fullscreen = false,
  text
}) => {
  const LoadingContent = () => (
    <div className={`ui-loading ui-loading--${size}`}>
      {variant === 'spinner' && (
        <div className="ui-loading__spinner">
          <svg viewBox="0 0 50 50" className="ui-loading__spinner-svg">
            <circle
              className="ui-loading__spinner-circle"
              cx="25"
              cy="25"
              r="20"
              fill="none"
              strokeWidth="5"
            />
          </svg>
        </div>
      )}
      
      {variant === 'dots' && (
        <div className="ui-loading__dots">
          <span className="ui-loading__dot" />
          <span className="ui-loading__dot" />
          <span className="ui-loading__dot" />
        </div>
      )}
      
      {variant === 'pulse' && (
        <div className="ui-loading__pulse" />
      )}
      
      {text && <p className="ui-loading__text">{text}</p>}
    </div>
  )

  if (fullscreen) {
    return (
      <div className="ui-loading-fullscreen">
        <LoadingContent />
      </div>
    )
  }

  return <LoadingContent />
}

