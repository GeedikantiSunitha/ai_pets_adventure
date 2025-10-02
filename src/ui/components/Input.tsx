'use client'

import React, { InputHTMLAttributes, ReactNode, forwardRef } from 'react'
import './Input.css'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({
  label,
  error,
  helperText,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  id,
  ...props
}, ref) => {
  const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`
  
  const containerClasses = [
    'ui-input-container',
    fullWidth && 'ui-input-container--full-width',
    error && 'ui-input-container--error',
    props.disabled && 'ui-input-container--disabled'
  ].filter(Boolean).join(' ')

  const inputClasses = [
    'ui-input',
    leftIcon && 'ui-input--with-left-icon',
    rightIcon && 'ui-input--with-right-icon',
    error && 'ui-input--error',
    className
  ].filter(Boolean).join(' ')

  return (
    <div className={containerClasses}>
      {label && (
        <label htmlFor={inputId} className="ui-input__label">
          {label}
          {props.required && <span className="ui-input__required">*</span>}
        </label>
      )}
      
      <div className="ui-input__wrapper">
        {leftIcon && (
          <span className="ui-input__icon ui-input__icon--left">
            {leftIcon}
          </span>
        )}
        
        <input
          ref={ref}
          id={inputId}
          className={inputClasses}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
          {...props}
        />
        
        {rightIcon && (
          <span className="ui-input__icon ui-input__icon--right">
            {rightIcon}
          </span>
        )}
      </div>
      
      {error && (
        <span id={`${inputId}-error`} className="ui-input__error">
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${inputId}-helper`} className="ui-input__helper">
          {helperText}
        </span>
      )}
    </div>
  )
})

Input.displayName = 'Input'

export interface TextareaProps extends InputHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  helperText?: string
  fullWidth?: boolean
  rows?: number
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  error,
  helperText,
  fullWidth = false,
  rows = 4,
  className = '',
  id,
  ...props
}, ref) => {
  const textareaId = id || `textarea-${Math.random().toString(36).substr(2, 9)}`
  
  const containerClasses = [
    'ui-input-container',
    fullWidth && 'ui-input-container--full-width',
    error && 'ui-input-container--error',
    props.disabled && 'ui-input-container--disabled'
  ].filter(Boolean).join(' ')

  const textareaClasses = [
    'ui-input ui-textarea',
    error && 'ui-input--error',
    className
  ].filter(Boolean).join(' ')

  return (
    <div className={containerClasses}>
      {label && (
        <label htmlFor={textareaId} className="ui-input__label">
          {label}
          {props.required && <span className="ui-input__required">*</span>}
        </label>
      )}
      
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={textareaClasses}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${textareaId}-error` : helperText ? `${textareaId}-helper` : undefined}
        {...props as any}
      />
      
      {error && (
        <span id={`${textareaId}-error`} className="ui-input__error">
          {error}
        </span>
      )}
      
      {helperText && !error && (
        <span id={`${textareaId}-helper`} className="ui-input__helper">
          {helperText}
        </span>
      )}
    </div>
  )
})

Textarea.displayName = 'Textarea'

