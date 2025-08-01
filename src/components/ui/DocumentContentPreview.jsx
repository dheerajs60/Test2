import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  DocumentTextIcon, 
  EyeIcon, 
  EyeSlashIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline'
import googleAIService from '../../services/googleAIService'
import documentUploadHandler from '../../services/documentUploadHandler'
import pdfProcessingInterceptor from '../../services/pdfProcessingInterceptor'

const DocumentContentPreview = ({ document, onContentChange }) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [documentContent, setDocumentContent] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [contentStatus, setContentStatus] = useState('not-loaded') // not-loaded, loading, loaded, error
  const [error, setError] = useState('')

  const loadDocumentContent = async () => {
    if (!document) return

    setIsLoading(true)
    setContentStatus('loading')
    setError('')

    try {
      console.log('🔍 Loading content for preview:', document.fileName)

      // First check if we have actual stored content
      const storedContent = documentUploadHandler.getStoredContent(document.ipfsHash, document.fileName)
      if (storedContent && storedContent.content) {
        console.log('✅ Found actual stored file content')
        setDocumentContent(storedContent.content)
        setContentStatus('loaded')

        if (onContentChange) {
          onContentChange(storedContent.content)
        }
        return
      }

      // Fallback to normal content retrieval
      const content = await googleAIService.getDocumentContent(document.ipfsHash, document.fileName)
      setDocumentContent(content)
      setContentStatus('loaded')

      // Notify parent component about content availability
      if (onContentChange) {
        onContentChange(content)
      }
    } catch (err) {
      console.error('Error loading document content:', err)
      setError(err.message)
      setContentStatus('error')
      setDocumentContent('')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (document) {
      loadDocumentContent()
    } else {
      setDocumentContent('')
      setContentStatus('not-loaded')
    }
  }, [document?.ipfsHash])

  if (!document) return null

  const getStatusInfo = () => {
    switch (contentStatus) {
      case 'loading':
        return {
          icon: ArrowPathIcon,
          text: 'Loading document content...',
          color: 'text-yellow-400',
          bgColor: 'bg-yellow-400/10'
        }
      case 'loaded':
        return {
          icon: CheckCircleIcon,
          text: `Content loaded (${documentContent.length} characters)`,
          color: 'text-neon-green',
          bgColor: 'bg-neon-green/10'
        }
      case 'error':
        return {
          icon: ExclamationTriangleIcon,
          text: 'Failed to load content',
          color: 'text-red-400',
          bgColor: 'bg-red-400/10'
        }
      default:
        return {
          icon: DocumentTextIcon,
          text: 'Content not loaded',
          color: 'text-gray-400',
          bgColor: 'bg-gray-400/10'
        }
    }
  }

  const statusInfo = getStatusInfo()
  const StatusIcon = statusInfo.icon
  const contentPreview = documentContent.substring(0, 300) + (documentContent.length > 300 ? '...' : '')

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-4"
    >
      <div className="bg-white/5 border border-white/10 rounded-lg p-3">
        {/* Status Header */}
        <div className="flex items-center justify-between mb-2">
          <div className={`flex items-center space-x-2 px-2 py-1 rounded ${statusInfo.bgColor}`}>
            <StatusIcon className={`w-4 h-4 ${statusInfo.color} ${isLoading ? 'animate-spin' : ''}`} />
            <span className={`text-xs font-medium ${statusInfo.color}`}>
              {statusInfo.text}
            </span>
          </div>
          
          {documentContent && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center space-x-1 text-xs text-gray-400 hover:text-white transition-colors"
            >
              {isExpanded ? <EyeSlashIcon className="w-3 h-3" /> : <EyeIcon className="w-3 h-3" />}
              <span>{isExpanded ? 'Hide' : 'Preview'}</span>
            </button>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="text-xs text-red-400 mb-2 p-2 bg-red-500/10 rounded">
            {error}
          </div>
        )}

        {/* Content Preview */}
        {isExpanded && documentContent && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-2"
          >
            <div className="text-xs text-gray-300 bg-black/20 p-3 rounded border max-h-40 overflow-y-auto">
              <div className="font-mono whitespace-pre-wrap">
                {contentPreview}
              </div>
              {documentContent.length > 300 && (
                <div className="text-gray-500 mt-2">
                  ... and {documentContent.length - 300} more characters
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Quick Info */}
        <div className="flex items-center justify-between text-xs text-gray-500 mt-2">
          <span>IPFS: {document.ipfsHash.slice(0, 20)}...</span>
          {documentContent && (
            <span>
              {document.fileName.toLowerCase().endsWith('.pdf') && pdfProcessingInterceptor.getProcessedContent(document.ipfsHash)
                ? '📄 PDF text extracted'
                : documentUploadHandler.getStoredContent(document.ipfsHash, document.fileName)
                ? '🎯 Actual file content'
                : documentContent.includes('❌') || documentContent.includes('This file type')
                ? '⚠️ Limited content'
                : '✅ Generated content'
              }
            </span>
          )}
        </div>

        {/* Reload Button */}
        {(contentStatus === 'error' || contentStatus === 'not-loaded') && (
          <button
            onClick={loadDocumentContent}
            disabled={isLoading}
            className="w-full mt-2 px-3 py-1 text-xs text-gray-400 hover:text-white border border-white/20 rounded transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Loading...' : 'Retry Loading Content'}
          </button>
        )}
      </div>
    </motion.div>
  )
}

export default DocumentContentPreview
