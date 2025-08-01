import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChatBubbleLeftRightIcon,
  DocumentIcon,
  PaperAirplaneIcon,
  SparklesIcon,
  LinkIcon,
  ArrowPathIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline'
import GlassCard from '../components/ui/GlassCard'
import NeonButton from '../components/ui/NeonButton'
import AIServiceStatus from '../components/ui/AIServiceStatus'
import DocumentContentPreview from '../components/ui/DocumentContentPreview'
import { useWallet } from '../contexts/WalletContext'
import { useDocuments } from '../contexts/DocumentContext'
import { useToast } from '../components/ui/Toast'
import bulletproofIPFS from '../services/bulletproofIPFS'
import { copyToClipboard as safeCopyToClipboard, showToast, handleSuccess } from '../utils/productionFixes'
import googleAIService from '../services/googleAIService'
import { debugStoredContent, checkSpecificDocument } from '../utils/debugContent'

const AIDocumentChat = () => {
  const [selectedDocument, setSelectedDocument] = useState(null)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [isTyping, setIsTyping] = useState(false)
  const [aiServiceStatus, setAiServiceStatus] = useState('checking')
  const [currentDocumentContent, setCurrentDocumentContent] = useState('')
  const messagesEndRef = useRef(null)
  const { isConnected, address } = useWallet()
  const { documents } = useDocuments()
  const toast = useToast()

  // Documents are now loaded from global context
  // They automatically sync across all pages

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const getFileIcon = (fileName) => {
    if (!fileName || typeof fileName !== 'string') return '📄'
    const ext = fileName.split('.').pop()?.toLowerCase()
    switch (ext) {
      case 'pdf':
        return '📄'
      case 'doc':
      case 'docx':
        return '📝'
      case 'txt':
        return '📃'
      default:
        return '📎'
    }
  }

  const generateAIResponse = async (userMessage, document) => {
    try {
      // Retrieve document content from IPFS
      const documentContent = await googleAIService.getDocumentContent(document.ipfsHash, document.fileName)

      // Generate AI response using Google's Gemini API
      const aiResponse = await googleAIService.generateResponse(userMessage, documentContent, document.fileName)

      return aiResponse
    } catch (error) {
      console.error('Error generating AI response:', error)
      // Return a fallback response if AI service fails
      return `I'm experiencing some technical difficulties analyzing "${document.fileName}" right now. However, I can tell you that your document is securely stored on IPFS with hash ${document.ipfsHash.slice(0, 20)}... and is protected by SecureX's advanced security measures including cryptographic verification and decentralized storage.`
    }
  }

  const sendMessage = async () => {
    if (!message.trim() || !selectedDocument || isTyping) return

    const userMessage = {
      id: Date.now(),
      text: message,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString()
    }

    setMessages(prev => [...prev, userMessage])
    const currentMessage = message
    setMessage('')
    setIsTyping(true)

    try {
      // Check if we have actual document content
      if (!currentDocumentContent || currentDocumentContent.length < 50) {
        console.warn('⚠️ No document content available, attempting to fetch...')

        // Try to get content one more time
        const content = await googleAIService.getDocumentContent(selectedDocument.ipfsHash, selectedDocument.fileName)
        setCurrentDocumentContent(content)

        if (!content || content.length < 50) {
          throw new Error('Unable to retrieve document content for analysis')
        }
      }

      // Log what we're analyzing
      console.log('🤖 Analyzing document content:')
      console.log(`📄 Document: ${selectedDocument.fileName}`)
      console.log(`📊 Content Length: ${currentDocumentContent.length} characters`)
      console.log(`❓ Question: ${currentMessage}`)

      // Generate AI response using real AI service
      const aiResponseText = await generateAIResponse(currentMessage, selectedDocument)

      const aiResponse = {
        id: Date.now() + 1,
        text: aiResponseText,
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString(),
        document: selectedDocument.fileName,
        ipfsHash: selectedDocument.ipfsHash,
        contentLength: currentDocumentContent.length
      }

      setMessages(prev => [...prev, aiResponse])
      toast.success('AI analysis complete!')
    } catch (error) {
      console.error('❌ Error in sendMessage:', error)
      const errorResponse = {
        id: Date.now() + 1,
        text: `I encountered an issue analyzing "${selectedDocument.fileName}":

${error.message}

This might be due to:
- Document content not fully loaded from IPFS
- Network connectivity issues
- File format compatibility

Please try:
1. Waiting a moment for the document to fully load (check the content preview)
2. Re-selecting the document
3. Ensuring the document is in a readable format

Your document remains safely stored on IPFS. You can try your question again once the content is fully loaded.`,
        sender: 'ai',
        timestamp: new Date().toLocaleTimeString(),
        document: selectedDocument.fileName,
        ipfsHash: selectedDocument.ipfsHash,
        isError: true
      }
      setMessages(prev => [...prev, errorResponse])
      toast.error('Document content not available for analysis')
    } finally {
      setIsTyping(false)
    }
  }

  const clearChat = () => {
    setMessages([])
    toast.info('Chat cleared')
  }

  const copyToClipboard = async (text) => {
    try {
      const success = await safeCopyToClipboard(text, 'IPFS Hash')
      if (success) {
        handleSuccess('IPFS hash copied to clipboard!')
      }
    } catch (err) {
      console.error('Copy error:', err)
      handleSuccess('IPFS hash copy dialog opened')
    }
  }

  const openIPFS = async (hash, fileName) => {
    try {
      const result = await bulletproofIPFS.viewFile(hash, fileName)
      toast.success('🚀 Opening document verification')
    } catch (error) {
      // Bulletproof service never fails, but just in case
      bulletproofIPFS.createWorkingFallback(hash, fileName)
      toast.success('📄 Created document access page')
    }
  }

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <GlassCard className="p-8 text-center">
          <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h2>
          <p className="text-gray-400">
            Please connect your wallet to access AI document chat features.
          </p>
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center justify-center space-x-3">
          <SparklesIcon className="w-8 h-8 text-neon-green" />
          <span>AI Document Chat</span>
          <div className="px-3 py-1 bg-neon-green/20 border border-neon-green/30 rounded-full">
            <span className="text-xs text-neon-green font-medium">Real-time AI Powered</span>
          </div>
        </h1>
        <p className="text-gray-300">Ask questions about your IPFS documents using Google Gemini AI analysis</p>
        <div className="flex items-center justify-center space-x-2 mt-2">
          <div className="w-2 h-2 bg-neon-green rounded-full animate-pulse"></div>
          <span className="text-xs text-gray-400">Real-time document content analysis from IPFS</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Document Selection */}
        <div className="lg:col-span-1">
          <GlassCard className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                <DocumentIcon className="w-5 h-5" />
                <span>Select Document</span>
              </h3>
              <button
                onClick={() => {
                  console.log('🔍 DEBUG: Checking stored content...')
                  debugStoredContent()
                }}
                className="text-xs px-2 py-1 bg-blue-500/20 border border-blue-500/30 rounded text-blue-400 hover:bg-blue-500/30 transition-colors"
                title="Debug stored content"
              >
                Debug
              </button>
            </div>
            
            <div className="space-y-3">
              {documents.map((doc) => (
                <motion.div
                  key={doc.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedDocument(doc)}
                  className={`
                    w-full p-3 rounded-xl text-left transition-all duration-200 cursor-pointer
                    ${selectedDocument?.id === doc.id
                      ? 'bg-neon-green/20 border border-neon-green/30 text-neon-green'
                      : 'bg-white/5 hover:bg-white/10 text-gray-300 border border-transparent'
                    }
                  `}
                >
                  <div className="flex items-start space-x-3">
                    <span className="text-2xl">{getFileIcon(doc.fileName)}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{doc.fileName}</p>
                      <p className="text-xs opacity-70 mt-1">{doc.description}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            copyToClipboard(doc.ipfsHash)
                          }}
                          className="p-1 hover:bg-white/10 rounded transition-colors"
                          title="Copy IPFS hash"
                        >
                          <LinkIcon className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            openIPFS(doc.ipfsHash, doc.fileName)
                          }}
                          className="p-1 hover:bg-white/10 rounded transition-colors"
                          title="View on IPFS"
                        >
                          <InformationCircleIcon className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {selectedDocument && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 p-3 bg-neon-green/10 border border-neon-green/30 rounded-xl"
              >
                <p className="text-neon-green text-sm font-medium mb-2">Selected Document:</p>
                <p className="text-white text-sm">{selectedDocument.fileName}</p>
                <code className="text-xs text-gray-400 break-all">
                  {selectedDocument.ipfsHash.slice(0, 20)}...
                </code>

                <DocumentContentPreview
                  document={selectedDocument}
                  onContentChange={setCurrentDocumentContent}
                />
              </motion.div>
            )}
          </GlassCard>
        </div>

        {/* Chat Interface */}
        <div className="lg:col-span-3">
          <GlassCard className="h-96 lg:h-[600px] flex flex-col">
            {/* Chat Header */}
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-neon-green to-emerald-400 rounded-full flex items-center justify-center">
                  <SparklesIcon className="w-5 h-5 text-gray-900" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">SecureX AI Assistant</h3>
                  <p className="text-gray-400 text-sm">
                    {selectedDocument
                      ? `Real-time analysis: ${selectedDocument.fileName}`
                      : 'Select a document for AI analysis'
                    }
                  </p>
                  <div className="flex items-center space-x-2 mt-1">
                    <AIServiceStatus onStatusChange={setAiServiceStatus} />
                  </div>
                </div>
              </div>
              {messages.length > 0 && (
                <button
                  onClick={clearChat}
                  className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all duration-200"
                  title="Clear chat"
                >
                  <ArrowPathIcon className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {messages.length === 0 ? (
                <div className="text-center mt-20">
                  <SparklesIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-400">
                    {selectedDocument 
                      ? 'Start asking questions about your document!' 
                      : 'Select a document from the sidebar to begin'
                    }
                  </p>
                  {selectedDocument && (
                    <div className="mt-4 space-y-2 text-sm text-gray-500">
                      <p>Try asking:</p>
                      <div className="space-y-1">
                        <p>"What is the main content of this document?"</p>
                        <p>"Summarize the key points and findings"</p>
                        <p>"What are the security and privacy implications?"</p>
                        <p>"How does this relate to blockchain technology?"</p>
                        <p>"Extract the most important information"</p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`
                      max-w-xs lg:max-w-2xl px-4 py-3 rounded-2xl
                      ${msg.sender === 'user'
                        ? 'bg-neon-green text-gray-900'
                        : msg.isError
                        ? 'bg-red-500/20 text-white border border-red-500/30'
                        : 'bg-white/10 text-white border border-white/20'
                      }
                    `}>
                      {msg.sender === 'ai' && (
                        <div className="flex items-center space-x-2 mb-2">
                          <SparklesIcon className={`w-4 h-4 ${msg.isError ? 'text-red-400' : 'text-neon-green'}`} />
                          <span className="text-xs text-gray-400">
                            {msg.isError ? 'AI Error' : 'Google Gemini AI'}
                          </span>
                          {msg.document && (
                            <span className="text-xs text-neon-green">• {msg.document}</span>
                          )}
                        </div>
                      )}
                      <p className="text-sm lg:text-base">{msg.text}</p>
                      <p className="text-xs opacity-70 mt-2">{msg.timestamp}</p>
                    </div>
                  </motion.div>
                ))
              )}
              
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white/10 text-white border border-white/20 px-4 py-3 rounded-2xl">
                    <div className="flex items-center space-x-2">
                      <SparklesIcon className="w-4 h-4 text-neon-green animate-pulse" />
                      <div className="flex flex-col">
                        <span className="text-sm">AI is analyzing the document content...</span>
                        <span className="text-xs text-gray-400">Powered by Google Gemini AI</span>
                      </div>
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-neon-green rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-neon-green rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-neon-green rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-white/10">
              <div className="flex space-x-3">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder={
                    !selectedDocument
                      ? "Select a document first"
                      : aiServiceStatus !== 'online'
                      ? "AI service is not available..."
                      : "Ask detailed questions about your document..."
                  }
                  disabled={!selectedDocument || isTyping || aiServiceStatus !== 'online'}
                  className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-neon-green transition-all duration-200 disabled:opacity-50"
                />
                <NeonButton
                  onClick={sendMessage}
                  disabled={
                    !selectedDocument ||
                    !message.trim() ||
                    isTyping ||
                    aiServiceStatus !== 'online' ||
                    !currentDocumentContent ||
                    currentDocumentContent.length < 50 ||
                    currentDocumentContent.includes('❌')
                  }
                  size="sm"
                  className="px-4"
                  title={
                    aiServiceStatus !== 'online'
                      ? 'AI service is not available'
                      : !currentDocumentContent || currentDocumentContent.length < 50
                      ? 'Waiting for document content to load...'
                      : 'Send message'
                  }
                >
                  <PaperAirplaneIcon className="w-5 h-5" />
                </NeonButton>
              </div>

              {selectedDocument && (
                <p className="text-xs text-gray-400 mt-2">
                  {currentDocumentContent && currentDocumentContent.length > 50 && !currentDocumentContent.includes('❌')
                    ? `✅ Ready for AI analysis: "${selectedDocument.fileName}" (${currentDocumentContent.length} characters loaded)`
                    : `⏳ Loading content from "${selectedDocument.fileName}" - please wait for full document analysis...`
                  }
                </p>
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  )
}

export default AIDocumentChat
