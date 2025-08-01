import React, { useState, useEffect } from 'react'
import { CheckCircleIcon, ExclamationTriangleIcon, ClockIcon } from '@heroicons/react/24/outline'
import { motion } from 'framer-motion'

const AIServiceStatus = ({ onStatusChange }) => {
  const [status, setStatus] = useState('checking') // checking, online, offline, error
  const [lastChecked, setLastChecked] = useState(null)

  const checkAIServiceStatus = async () => {
    try {
      setStatus('checking')
      
      // Simple test to check if the API key is configured
      const apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY
      if (!apiKey) {
        setStatus('error')
        return
      }

      // Test a simple API call to check connectivity
      const testResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [{
                text: 'Test connection'
              }]
            }],
            generationConfig: {
              maxOutputTokens: 1,
            }
          })
        }
      )

      if (testResponse.ok || testResponse.status === 400) {
        // Status 400 is expected for our minimal test, it means the API is reachable
        setStatus('online')
      } else {
        setStatus('offline')
      }
    } catch (error) {
      console.log('AI service check:', error.message)
      setStatus('offline')
    } finally {
      setLastChecked(new Date())
      if (onStatusChange) {
        onStatusChange(status)
      }
    }
  }

  useEffect(() => {
    checkAIServiceStatus()
    // Check status every 5 minutes
    const interval = setInterval(checkAIServiceStatus, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const getStatusInfo = () => {
    switch (status) {
      case 'checking':
        return {
          icon: ClockIcon,
          text: 'Checking AI Service...',
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-400/20',
          borderColor: 'border-yellow-400/30'
        }
      case 'online':
        return {
          icon: CheckCircleIcon,
          text: 'Google AI Online',
          color: 'text-neon-green',
          bgColor: 'bg-neon-green/20',
          borderColor: 'border-neon-green/30'
        }
      case 'offline':
        return {
          icon: ExclamationTriangleIcon,
          text: 'AI Service Offline',
          color: 'text-orange-400',
          bgColor: 'bg-orange-400/20',
          borderColor: 'border-orange-400/30'
        }
      case 'error':
        return {
          icon: ExclamationTriangleIcon,
          text: 'AI Configuration Error',
          color: 'text-red-400',
          bgColor: 'bg-red-400/20',
          borderColor: 'border-red-400/30'
        }
      default:
        return {
          icon: ClockIcon,
          text: 'Unknown Status',
          color: 'text-gray-400',
          bgColor: 'bg-gray-400/20',
          borderColor: 'border-gray-400/30'
        }
    }
  }

  const statusInfo = getStatusInfo()
  const StatusIcon = statusInfo.icon

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`
        flex items-center space-x-2 px-3 py-2 rounded-lg
        ${statusInfo.bgColor} ${statusInfo.borderColor} border
      `}
    >
      <StatusIcon className={`w-4 h-4 ${statusInfo.color} ${status === 'checking' ? 'animate-spin' : ''}`} />
      <span className={`text-sm font-medium ${statusInfo.color}`}>
        {statusInfo.text}
      </span>
      {lastChecked && status !== 'checking' && (
        <button
          onClick={checkAIServiceStatus}
          className="text-xs text-gray-400 hover:text-white transition-colors ml-2 px-1 py-0.5 rounded hover:bg-white/10"
          title="Refresh AI service status"
        >
          ↻
        </button>
      )}
    </motion.div>
  )
}

export default AIServiceStatus
