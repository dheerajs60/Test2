import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  PaperAirplaneIcon,
  DocumentIcon,
  SparklesIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  ArrowDownTrayIcon,
  ClipboardDocumentIcon,
  EllipsisVerticalIcon,
  PlusIcon,
  ChatBubbleLeftRightIcon,
  LightBulbIcon,
  BookOpenIcon,
  ClockIcon,
  ShareIcon
} from '@heroicons/react/24/outline'
import { CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/solid'
import GlassCard from '../components/ui/GlassCard'
import NeonButton from '../components/ui/NeonButton'
import { useWallet } from '../contexts/WalletContext'
import { useDocuments } from '../contexts/DocumentContext'
import { useToast } from '../components/ui/Toast'
import aiDocumentService from '../services/aiDocumentService'
import pdfDiagnostics from '../utils/pdfDiagnostics'

const AIDocumentChatAdvanced = () => {
  // Core chat state
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState(null)
  
  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [showDocumentDetails, setShowDocumentDetails] = useState(false)
  const [conversationTitle, setConversationTitle] = useState('New Conversation')
  
  // Document processing state
  const [documentContent, setDocumentContent] = useState('')
  const [documentSummary, setDocumentSummary] = useState('')
  const [processingStatus, setProcessingStatus] = useState('idle') // idle, processing, completed, error
  const [extractedKeyPoints, setExtractedKeyPoints] = useState([])
  
  // Advanced features state
  const [conversationHistory, setConversationHistory] = useState([])
  const [currentConversationId, setCurrentConversationId] = useState(null)
  // Removed suggested questions functionality per user request
  
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)
  const { isConnected } = useWallet()
  const { documents } = useDocuments()
  const toast = useToast()

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // Initialize conversation and ChatGPT mode
  useEffect(() => {
    if (!currentConversationId) {
      const newConversationId = `conv_${Date.now()}`
      setCurrentConversationId(newConversationId)

      // Load conversation history from localStorage
      const savedConversations = JSON.parse(localStorage.getItem('ai_conversations') || '[]')
      setConversationHistory(savedConversations)

      // Initialize ChatGPT-style welcome message
      initializeChatGPTMode()
    }
  }, [currentConversationId, documents])

  // Process document when selected
  useEffect(() => {
    if (selectedDocument) {
      processSelectedDocument(selectedDocument)
    }
  }, [selectedDocument])

  // Initialize ChatGPT-style conversation
  const initializeChatGPTMode = async () => {
    try {
      console.log('🤖 Initializing ChatGPT-style document chat...')

      // Get all available documents
      const availableDocs = documents.filter(doc => doc.status === 'completed')

      if (availableDocs.length > 0) {
        const welcomeMessage = {
          id: `ai_${Date.now()}`,
          type: 'ai',
          text: `Hello! I'm your AI document assistant. I have access to ${availableDocs.length} document${availableDocs.length > 1 ? 's' : ''} in your collection:

${availableDocs.map(doc => `• ${doc.fileName}`).join('\n')}

You can ask me to:
• **Summarize** any document or all documents
• **Explain** specific concepts or content
• **Analyze** document content and extract insights
• **Answer questions** about your documents
• **Compare** multiple documents

Just ask me anything - I'll automatically find and use the most relevant documents to answer your questions!`,
          timestamp: new Date().toLocaleTimeString()
        }
        setMessages([welcomeMessage])
      } else {
        const noDocsMessage = {
          id: `ai_${Date.now()}`,
          type: 'ai',
          text: `Hello! I'm your AI document assistant. I don't see any documents in your collection yet.

To get started:
1. Upload documents using the Upload page
2. Come back here and ask me questions like:
   - "Summarize my documents"
   - "What is this document about?"
   - "Explain the key points"

I'll analyze your documents and provide intelligent responses just like ChatGPT!`,
          timestamp: new Date().toLocaleTimeString()
        }
        setMessages([noDocsMessage])
      }

      setProcessingStatus('completed')
    } catch (error) {
      console.error('❌ Error initializing chat:', error)
      setProcessingStatus('error')
    }
  }

  // Process document content and extract insights
  const processSelectedDocument = async (document) => {
    setProcessingStatus('processing')
    setDocumentContent('')
    setDocumentSummary('')
    setExtractedKeyPoints([])

    try {
      console.log('���� Processing document:', document.fileName)
      
      // Extract document content using the new AI service
      const content = await aiDocumentService.extractDocumentContent(document)

      if (content && content.length > 100) {
        setDocumentContent(content)
        setProcessingStatus('completed')
        
        // Generate document summary and insights
        await generateDocumentInsights(content, document.fileName)
        
        // Update conversation title
        setConversationTitle(`${document.fileName} - Analysis`)
        
        // Add system message about document processing
        const systemMessage = {
          id: `system_${Date.now()}`,
          type: 'system',
          text: `📄 Document "${document.fileName}" loaded successfully. ${content.length} characters processed. You can now ask detailed questions about this document.`,
          timestamp: new Date().toLocaleTimeString(),
          document: document.fileName
        }
        setMessages(prev => [...prev, systemMessage])
        
      } else {
        throw new Error('Could not extract readable content from document')
      }
      
    } catch (error) {
      console.error('Error processing document:', error)
      setProcessingStatus('error')
      toast.error(`Failed to process document: ${error.message}`)
      
      const errorMessage = {
        id: `error_${Date.now()}`,
        type: 'system',
        text: `❌ Failed to process "${document.fileName}". ${error.message}`,
        timestamp: new Date().toLocaleTimeString(),
        isError: true
      }
      setMessages(prev => [...prev, errorMessage])
    }
  }

  // Generate document insights using AI
  const generateDocumentInsights = async (content, fileName) => {
    try {
      // Generate summary
      const summary = await aiDocumentService.generateDocumentSummary(content, fileName)
      setDocumentSummary(summary)

      // Extract key points
      const keyPoints = await aiDocumentService.extractKeyPoints(content, fileName)
      setExtractedKeyPoints(keyPoints)

      // Suggested questions removed per user request

    } catch (error) {
      console.error('Error generating insights:', error)
    }
  }

  // Reconstruct file from document metadata (simplified version)
  const reconstructFileFromMetadata = async (document) => {
    // This is a simplified version - in a real implementation,
    // you'd fetch the actual file from IPFS
    return null
  }

  // Send message to AI (ChatGPT-style)
  const sendMessage = async () => {
    if (!inputMessage.trim() || isTyping) return

    const userMessage = {
      id: `user_${Date.now()}`,
      type: 'user',
      text: inputMessage.trim(),
      timestamp: new Date().toLocaleTimeString()
    }

    setMessages(prev => [...prev, userMessage])
    const messageText = inputMessage.trim()
    setInputMessage('')
    setIsTyping(true)

    try {
      // Get all available documents
      const availableDocuments = documents.filter(doc => doc.status === 'completed')

      // Use ChatGPT-style conversation with auto-document discovery
      const result = await aiDocumentService.chatWithDocuments(
        messageText,
        messages, // Conversation history
        availableDocuments
      )

      let responseText = result.response

      // Add source information if documents were used
      if (result.hasDocuments && result.sources) {
        responseText += `\n\n📚 *Sources: ${result.sources}*`
      }

      const aiMessage = {
        id: `ai_${Date.now()}`,
        type: 'ai',
        text: responseText,
        timestamp: new Date().toLocaleTimeString(),
        sources: result.sources,
        documentsUsed: result.documentsUsed
      }

      setMessages(prev => [...prev, aiMessage])

      if (result.documentsUsed > 0) {
        toast.success(`Response generated using ${result.documentsUsed} document${result.documentsUsed > 1 ? 's' : ''}`)
      } else {
        toast.success('Response generated')
      }

      // Save conversation
      saveConversation([...messages, userMessage, aiMessage])
      
    } catch (error) {
      console.error('Error generating AI response:', error)
      const errorMessage = {
        id: `error_${Date.now()}`,
        type: 'ai',
        text: `I apologize, but I encountered an error while processing your question: ${error.message}. Please try rephrasing your question or check your connection.`,
        timestamp: new Date().toLocaleTimeString(),
        isError: true
      }
      setMessages(prev => [...prev, errorMessage])
      toast.error('Failed to generate response')
    } finally {
      setIsTyping(false)
    }
  }

  // Suggested questions functionality removed per user request

  // Save conversation to localStorage
  const saveConversation = (currentMessages) => {
    if (!currentConversationId) return

    const conversation = {
      id: currentConversationId,
      title: conversationTitle,
      document: selectedDocument?.fileName || 'No document',
      messages: currentMessages,
      lastUpdated: new Date().toISOString(),
      documentHash: selectedDocument?.ipfsHash
    }

    const savedConversations = JSON.parse(localStorage.getItem('ai_conversations') || '[]')
    const existingIndex = savedConversations.findIndex(c => c.id === currentConversationId)
    
    if (existingIndex >= 0) {
      savedConversations[existingIndex] = conversation
    } else {
      savedConversations.unshift(conversation)
    }

    // Keep only last 20 conversations
    if (savedConversations.length > 20) {
      savedConversations.splice(20)
    }

    localStorage.setItem('ai_conversations', JSON.stringify(savedConversations))
    setConversationHistory(savedConversations)
  }

  // Start new conversation
  const startNewConversation = () => {
    setMessages([])
    setCurrentConversationId(`conv_${Date.now()}`)
    setConversationTitle('New Conversation')
    setDocumentContent('')
    setDocumentSummary('')
    setExtractedKeyPoints([])
    setSelectedDocument(null)
    setProcessingStatus('idle')
  }

  // Load conversation
  const loadConversation = (conversation) => {
    setMessages(conversation.messages)
    setCurrentConversationId(conversation.id)
    setConversationTitle(conversation.title)
    
    // Try to reload the document if available
    const document = documents.find(d => d.ipfsHash === conversation.documentHash)
    if (document) {
      setSelectedDocument(document)
    }
  }

  // Clear all conversations
  const clearAllConversations = () => {
    localStorage.removeItem('ai_conversations')
    setConversationHistory([])
    startNewConversation()
    toast.success('All conversations cleared')
  }

  // Export conversation
  const exportConversation = () => {
    if (messages.length === 0) return

    const exportData = {
      title: conversationTitle,
      document: selectedDocument?.fileName || 'No document',
      exportDate: new Date().toISOString(),
      messages: messages.map(msg => ({
        type: msg.type,
        text: msg.text,
        timestamp: msg.timestamp
      }))
    }

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ai-conversation-${conversationTitle.replace(/[^a-zA-Z0-9]/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Conversation exported')
  }

  // Handle Enter key
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Filter documents based on search
  const filteredDocuments = documents.filter(doc =>
    doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <GlassCard className="p-8 text-center">
          <ChatBubbleLeftRightIcon className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h2>
          <p className="text-gray-400">
            Please connect your wallet to access the AI Document Chat feature.
          </p>
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="h-screen flex bg-gradient-to-br from-midnight-900 via-midnight-800 to-midnight-900">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ x: -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -300, opacity: 0 }}
            className="w-80 bg-glass-dark backdrop-blur-xl border-r border-white/10 flex flex-col"
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-white flex items-center space-x-2">
                  <SparklesIcon className="w-5 h-5 text-neon-green" />
                  <span>AI Document Chat</span>
                </h2>
                <button
                  onClick={startNewConversation}
                  className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                  title="New conversation"
                >
                  <PlusIcon className="w-5 h-5" />
                </button>
              </div>

              {/* Document Search */}
              <div className="relative mb-4">
                <MagnifyingGlassIcon className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search documents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-neon-green transition-all"
                />
              </div>
            </div>

            {/* Documents List */}
            <div className="flex-1 overflow-y-auto p-4">
              <h3 className="text-sm font-medium text-gray-400 mb-3">DOCUMENTS</h3>
              <div className="space-y-2">
                {filteredDocuments.map((doc) => (
                  <motion.div
                    key={doc.id}
                    whileHover={{ scale: 1.02 }}
                    onClick={() => setSelectedDocument(doc)}
                    className={`
                      p-3 rounded-lg cursor-pointer transition-all duration-200
                      ${selectedDocument?.id === doc.id
                        ? 'bg-neon-green/20 border border-neon-green/30'
                        : 'bg-white/5 hover:bg-white/10 border border-transparent'
                      }
                    `}
                  >
                    <div className="flex items-start space-x-3">
                      <DocumentIcon className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className={`font-medium truncate ${selectedDocument?.id === doc.id ? 'text-neon-green' : 'text-white'}`}>
                          {doc.fileName}
                        </p>
                        <p className="text-xs text-gray-400 truncate mt-1">
                          {doc.description || 'No description'}
                        </p>
                        <div className="flex items-center space-x-2 mt-2">
                          <span className="text-xs px-2 py-0.5 bg-blue-500/20 text-blue-400 rounded">
                            {doc.fileName.split('.').pop()?.toUpperCase()}
                          </span>
                          <span className="text-xs text-gray-500">
                            {Math.round((doc.fileSize || 0) / 1024)}KB
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {filteredDocuments.length === 0 && (
                <div className="text-center py-8">
                  <DocumentIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">
                    {searchQuery ? 'No documents match your search' : 'No documents available'}
                  </p>
                </div>
              )}
            </div>

            {/* Conversation History */}
            <div className="border-t border-white/10 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-gray-400">RECENT CHATS</h3>
                <button
                  onClick={clearAllConversations}
                  className="text-xs text-gray-400 hover:text-red-400 transition-colors"
                  title="Clear all conversations"
                >
                  <TrashIcon className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {conversationHistory.slice(0, 5).map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => loadConversation(conv)}
                    className={`
                      w-full text-left p-2 rounded text-xs transition-all
                      ${currentConversationId === conv.id
                        ? 'bg-neon-green/20 text-neon-green'
                        : 'text-gray-400 hover:bg-white/10 hover:text-white'
                      }
                    `}
                  >
                    <div className="truncate font-medium">{conv.title}</div>
                    <div className="truncate text-xs opacity-70">{conv.document}</div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-glass-dark backdrop-blur-xl border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all lg:hidden"
              >
                <ChatBubbleLeftRightIcon className="w-5 h-5" />
              </button>
              
              <div>
                <h1 className="text-xl font-semibold text-white">
                  {conversationTitle}
                </h1>
                {selectedDocument && (
                  <div className="flex items-center space-x-2 mt-1">
                    <div className={`flex items-center space-x-2 px-2 py-1 rounded-full text-xs ${
                      processingStatus === 'completed' ? 'bg-green-500/20 text-green-400' :
                      processingStatus === 'processing' ? 'bg-yellow-500/20 text-yellow-400' :
                      processingStatus === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {processingStatus === 'completed' && <CheckCircleIcon className="w-3 h-3" />}
                      {processingStatus === 'processing' && <ClockIcon className="w-3 h-3 animate-spin" />}
                      {processingStatus === 'error' && <ExclamationTriangleIcon className="w-3 h-3" />}
                      <span>
                        {processingStatus === 'completed' && 'Document Ready'}
                        {processingStatus === 'processing' && 'Processing...'}
                        {processingStatus === 'error' && 'Processing Failed'}
                        {processingStatus === 'idle' && 'Idle'}
                      </span>
                    </div>
                    {documentContent && (
                      <span className="text-xs text-gray-400">
                        {documentContent.length.toLocaleString()} characters
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowDocumentDetails(!showDocumentDetails)}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                title="Document details"
              >
                <BookOpenIcon className="w-5 h-5" />
              </button>
              <button
                onClick={exportConversation}
                disabled={messages.length === 0}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all disabled:opacity-50"
                title="Export conversation"
              >
                <ArrowDownTrayIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(messages.map(m => `${m.type === 'user' ? 'You' : 'AI'}: ${m.text}`).join('\n\n'))
                  toast.success('Conversation copied to clipboard')
                }}
                disabled={messages.length === 0}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all disabled:opacity-50"
                title="Copy conversation"
              >
                <ClipboardDocumentIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 flex">
          {/* Messages Area */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {messages.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center max-w-md">
                    <SparklesIcon className="w-16 h-16 text-neon-green mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-white mb-2">
                      AI Document Assistant
                    </h3>
                    <p className="text-gray-400 mb-6">
                      {selectedDocument 
                        ? `Ready to analyze "${selectedDocument.fileName}". Ask me anything about this document!`
                        : 'Select a document from the sidebar to start a conversation.'
                      }
                    </p>
                    

                  </div>
                </div>
              ) : (
                messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`
                      max-w-3xl px-6 py-4 rounded-2xl
                      ${message.type === 'user'
                        ? 'bg-neon-green text-gray-900'
                        : message.type === 'system'
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        : message.isError
                        ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                        : 'bg-white/10 text-white border border-white/20'
                      }
                    `}>
                      {message.type === 'ai' && (
                        <div className="flex items-center space-x-2 mb-3">
                          <SparklesIcon className="w-4 h-4 text-neon-green" />
                          <span className="text-xs text-gray-400">AI Assistant</span>
                          {message.document && (
                            <span className="text-xs text-neon-green">• {message.document}</span>
                          )}
                        </div>
                      )}
                      <div className="prose prose-invert prose-sm max-w-none">
                        <p className="whitespace-pre-wrap">{message.text}</p>
                      </div>
                      <p className="text-xs opacity-70 mt-3">{message.timestamp}</p>
                    </div>
                  </motion.div>
                ))
              )}

              {/* Typing Indicator */}
              {isTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex justify-start"
                >
                  <div className="bg-white/10 text-white border border-white/20 px-6 py-4 rounded-2xl">
                    <div className="flex items-center space-x-3">
                      <SparklesIcon className="w-4 h-4 text-neon-green animate-pulse" />
                      <span className="text-sm">AI is analyzing your question...</span>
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

            {/* Input Area */}
            <div className="border-t border-white/10 p-6">
              <div className="flex space-x-4">
                <div className="flex-1">
                  <textarea
                    ref={inputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyPress}
                    placeholder={
                      selectedDocument 
                        ? `Ask anything about "${selectedDocument.fileName}"...`
                        : "Select a document to start chatting..."
                    }
                    disabled={!selectedDocument || isTyping || processingStatus !== 'completed'}
                    rows={1}
                    className="w-full bg-white/10 border border-white/20 rounded-2xl px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-neon-green transition-all resize-none disabled:opacity-50"
                    style={{ minHeight: '50px', maxHeight: '150px' }}
                  />
                  
                  {selectedDocument && processingStatus !== 'completed' && (
                    <p className="text-xs text-yellow-400 mt-2">
                      Document is being processed. Please wait before asking questions.
                    </p>
                  )}
                </div>

                <NeonButton
                  onClick={sendMessage}
                  disabled={!selectedDocument || !inputMessage.trim() || isTyping || processingStatus !== 'completed'}
                  className="px-6 py-3 flex items-center space-x-2"
                >
                  <PaperAirplaneIcon className="w-5 h-5" />
                  <span>Send</span>
                </NeonButton>
              </div>
            </div>
          </div>

          {/* Document Details Panel */}
          <AnimatePresence>
            {showDocumentDetails && selectedDocument && (
              <motion.div
                initial={{ x: 400, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 400, opacity: 0 }}
                className="w-96 bg-glass-dark backdrop-blur-xl border-l border-white/10 p-6 overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-white">Document Details</h3>
                  <button
                    onClick={() => setShowDocumentDetails(false)}
                    className="p-1 text-gray-400 hover:text-white transition-colors"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Document Info */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">DOCUMENT INFO</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-gray-400">Name:</span>
                        <span className="text-white ml-2">{selectedDocument.fileName}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Size:</span>
                        <span className="text-white ml-2">{Math.round((selectedDocument.fileSize || 0) / 1024)}KB</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Type:</span>
                        <span className="text-white ml-2">{selectedDocument.type || 'Unknown'}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Uploaded:</span>
                        <span className="text-white ml-2">
                          {new Date(selectedDocument.uploadDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Document Summary */}
                  {documentSummary && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-400 mb-3">SUMMARY</h4>
                      <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                        <p className="text-sm text-gray-300">{documentSummary}</p>
                      </div>
                    </div>
                  )}

                  {/* Key Points */}
                  {extractedKeyPoints.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-gray-400 mb-3">KEY POINTS</h4>
                      <div className="space-y-2">
                        {extractedKeyPoints.map((point, index) => (
                          <div key={index} className="flex items-start space-x-2">
                            <LightBulbIcon className="w-4 h-4 text-neon-green flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-gray-300">{point.replace(/^\d+\.\s*/, '').replace(/^-\s*/, '')}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Processing Status */}
                  <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-3">PROCESSING STATUS</h4>
                    <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
                      processingStatus === 'completed' ? 'bg-green-500/20 text-green-400' :
                      processingStatus === 'processing' ? 'bg-yellow-500/20 text-yellow-400' :
                      processingStatus === 'error' ? 'bg-red-500/20 text-red-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {processingStatus === 'completed' && <CheckCircleIcon className="w-4 h-4" />}
                      {processingStatus === 'processing' && <ClockIcon className="w-4 h-4 animate-spin" />}
                      {processingStatus === 'error' && <ExclamationTriangleIcon className="w-4 h-4" />}
                      <span className="text-sm font-medium">
                        {processingStatus === 'completed' && 'Ready for Questions'}
                        {processingStatus === 'processing' && 'Processing Document...'}
                        {processingStatus === 'error' && 'Processing Failed'}
                        {processingStatus === 'idle' && 'Not Processed'}
                      </span>
                    </div>
                    {documentContent && (
                      <p className="text-xs text-gray-400 mt-2">
                        {documentContent.length.toLocaleString()} characters extracted
                      </p>
                    )}

                    {/* PDF Diagnostics */}
                    {selectedDocument?.fileName.toLowerCase().endsWith('.pdf') && (
                      <div className="mt-3">
                        <button
                          onClick={async () => {
                            console.log('🔍 Running PDF diagnostics...')
                            const diagnostics = await pdfDiagnostics.diagnosePDFDocument(selectedDocument)
                            console.log('📊 Diagnostics complete:', diagnostics)

                            // Try quick fix if there are issues
                            if (processingStatus === 'error' || !documentContent) {
                              const fixResult = await pdfDiagnostics.attemptQuickFix(selectedDocument)
                              if (fixResult.success) {
                                setDocumentContent(fixResult.content)
                                setProcessingStatus('completed')
                                toast.success(`PDF processing fixed using ${fixResult.method}`)
                              }
                            }
                          }}
                          className="w-full px-3 py-2 text-xs bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-lg text-blue-400 transition-all"
                        >
                          🔧 Diagnose PDF Processing
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export default AIDocumentChatAdvanced
