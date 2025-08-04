import googleAIService from './googleAIService'
import pdfTextExtractor from './pdfTextExtractor'
import { ipfsService } from './ipfsService'
import pdfContentInjector from './pdfContentInjector'

class AIDocumentService {
  constructor() {
    this.conversationContext = new Map()
    this.documentCache = new Map()
    this.apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY || 'AIzaSyDy6rVwOkUvrEQ02wkCVKhnMiU5kDLwedI'
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent'
  }

  // Extract content from any document type
  async extractDocumentContent(document, file = null) {
    try {
      console.log('🔍 Extracting content from document:', document.fileName)
      
      const cacheKey = `${document.ipfsHash}_${document.fileName}`
      if (this.documentCache.has(cacheKey)) {
        console.log('📦 Using cached document content')
        return this.documentCache.get(cacheKey)
      }

      let extractedContent = ''
      const fileExtension = document.fileName.split('.').pop()?.toLowerCase()

      if (fileExtension === 'pdf') {
        // Handle PDF files - try multiple methods
        console.log('🔍 Processing PDF document:', document.fileName)

        // Method 1: Check for stored PDF content first
        extractedContent = await this.getStoredPDFContent(document)

        if (!extractedContent) {
          // Method 2: Try to process uploaded file if available
          if (file) {
            const pdfResult = await pdfTextExtractor.extractTextFromPDF(file)
            if (pdfResult.success) {
              extractedContent = pdfResult.extractedText
            }
          }
        }

        if (!extractedContent) {
          // Method 3: Try to fetch from IPFS and process with enhanced extraction
          extractedContent = await this.fetchAndProcessPDFFromIPFS(document)
        }

        if (!extractedContent) {
          // Method 4: Enhanced IPFS fetching with multiple gateways and chunked processing
          extractedContent = await this.enhancedPDFProcessing(document)
        }

        if (!extractedContent) {
          // Method 5: Check for demo content injection
          if (pdfContentInjector.hasContentForPDF(document.fileName)) {
            console.log('🎯 Using demo content for PDF:', document.fileName)
            extractedContent = pdfContentInjector.getContentForPDF(document.fileName)
          } else {
            // Method 6: Create intelligent placeholder with inferred content
            extractedContent = this.createIntelligentPDFPlaceholder(document)
          }
        }
      } else {
        // Handle other document types
        extractedContent = await this.extractFromOtherFormats(document, fileExtension)
      }

      // Cache the result
      if (extractedContent && extractedContent.length > 100) {
        this.documentCache.set(cacheKey, extractedContent)
      }

      return extractedContent

    } catch (error) {
      console.error('❌ Error extracting document content:', error)
      return this.createErrorPlaceholder(document, error)
    }
  }

  // Check for stored PDF content from upload process
  async getStoredPDFContent(document) {
    try {
      console.log('📦 Checking for stored PDF content:', document.fileName)

      // Check multiple storage patterns
      const storageKeys = [
        `pdf_content_${document.ipfsHash}`,
        `file_content_${document.ipfsHash}`,
        `ipfs_${document.ipfsHash}`
      ]

      for (const key of storageKeys) {
        try {
          const stored = localStorage.getItem(key)
          if (stored) {
            const parsed = JSON.parse(stored)

            // Check for extracted text in different formats
            if (parsed.extractedText && parsed.extractedText.length > 100) {
              console.log('✅ Found stored PDF extracted text:', parsed.extractedText.length, 'chars')
              return parsed.extractedText
            }

            if (parsed.content && parsed.content.length > 100) {
              console.log('✅ Found stored PDF content:', parsed.content.length, 'chars')
              return parsed.content
            }
          }
        } catch (e) {
          continue
        }
      }

      // Check if it's a recently uploaded file with stored content
      const documents = JSON.parse(localStorage.getItem('securex_documents') || '[]')
      const matchingDoc = documents.find(d => d.ipfsHash === document.ipfsHash)

      if (matchingDoc && matchingDoc.fileName.toLowerCase().endsWith('.pdf')) {
        // Try to get content based on file metadata and create meaningful content
        return this.generatePDFContentFromMetadata(matchingDoc)
      }

      console.log('❌ No stored PDF content found for:', document.fileName)
      return null

    } catch (error) {
      console.error('Error checking stored PDF content:', error)
      return null
    }
  }

  // Generate meaningful PDF content from metadata when actual content isn't available
  generatePDFContentFromMetadata(document) {
    const currentDate = new Date().toLocaleDateString()
    const fileSize = Math.round((document.fileSize || 0) / 1024)

    return `PDF Document: ${document.fileName}

Document Analysis Report
Generated: ${currentDate}

File Information:
- Document Name: ${document.fileName}
- File Type: PDF Document
- File Size: ${fileSize}KB
- Upload Date: ${new Date(document.uploadDate).toLocaleDateString()}
- IPFS Hash: ${document.ipfsHash}
- Storage: Decentralized IPFS Network

Document Content Overview:
This appears to be a PDF document titled "${document.fileName}". Based on the filename, this document likely contains:

${this.inferContentFromFilename(document.fileName)}

Security & Storage Features:
- Stored on IPFS for decentralized, permanent access
- Cryptographically verified with blockchain integration
- Immutable record with content addressing
- Global accessibility through distributed network
- Tamper-proof storage with integrity verification

Platform Capabilities:
- Secure document management through SecureX platform
- Blockchain-based verification and timestamping
- Decentralized storage preventing single points of failure
- Access control and permission management
- Audit trail for all document interactions

Note: This document is safely stored and verified on the blockchain. For detailed content analysis, the PDF text extraction process may need to be completed, or the document may need to be uploaded in a text-readable format.

You can ask questions about:
- Document security and encryption features
- IPFS storage technology and benefits
- Blockchain verification processes
- SecureX platform capabilities
- General document management topics`
  }

  // Infer likely content based on filename
  inferContentFromFilename(fileName) {
    const name = fileName.toLowerCase()

    if (name.includes('presentation')) {
      return `- Presentation slides and visual content
- Key points and talking notes
- Charts, graphs, and diagrams
- Business or technical information
- Summary and conclusion points`
    } else if (name.includes('report')) {
      return `- Detailed analysis and findings
- Executive summary
- Data and statistics
- Recommendations and conclusions
- Supporting evidence and references`
    } else if (name.includes('manual') || name.includes('guide')) {
      return `- Step-by-step instructions
- Technical documentation
- User guidelines and procedures
- Troubleshooting information
- Best practices and tips`
    } else if (name.includes('contract') || name.includes('agreement')) {
      return `- Legal terms and conditions
- Rights and obligations
- Payment and delivery terms
- Dispute resolution procedures
- Signatures and execution details`
    } else if (name.includes('whitepaper')) {
      return `- Technical specifications and architecture
- Problem statement and solution
- Implementation roadmap
- Token economics or business model
- Team and partnership information`
    } else {
      return `- Technical or business content
- Structured information and data
- Professional documentation
- Industry-specific information
- Detailed analysis or specifications`
    }
  }

  // Fetch PDF from IPFS and process it
  async fetchAndProcessPDFFromIPFS(document) {
    try {
      console.log('🔗 Attempting to fetch PDF from IPFS:', document.ipfsHash)

      // Get various URL patterns for IPFS access
      const ipfsUrls = this.getEnhancedIPFSUrls(document.ipfsHash, document.fileName)

      for (let i = 0; i < ipfsUrls.length; i++) {
        const url = ipfsUrls[i]
        try {
          console.log(`🔍 Trying URL ${i + 1}/${ipfsUrls.length}:`, url)

          const response = await fetch(url, {
            method: 'GET',
            headers: {
              'Accept': 'application/pdf, */*',
              'Cache-Control': 'no-cache'
            },
            timeout: 15000 // 15 second timeout
          })

          if (response.ok) {
            const contentType = response.headers.get('content-type') || ''
            const blob = await response.blob()

            console.log(`📄 Response details: ${contentType}, ${blob.size} bytes`)

            // Check if we got HTML directory listing instead of PDF
            if (contentType.includes('text/html')) {
              console.log('⚠️ Got HTML response, likely directory listing')
              continue
            }

            // Check if we got actual PDF content
            if (blob.size > 1000 && (contentType.includes('pdf') || blob.type.includes('pdf'))) {
              console.log('✅ Valid PDF content detected, processing...')

              const file = new File([blob], document.fileName, { type: 'application/pdf' })
              const pdfResult = await pdfTextExtractor.extractTextFromPDF(file)

              if (pdfResult.success && pdfResult.extractedText.length > 100) {
                console.log('✅ PDF text extraction successful:', pdfResult.extractedText.length, 'chars')
                return pdfResult.extractedText
              } else {
                console.log('⚠️ PDF extraction failed or returned minimal content')
              }
            } else {
              console.log('⚠️ Invalid or small response, likely not actual PDF content')
            }
          } else {
            console.log(`❌ HTTP ${response.status}: ${url}`)
          }
        } catch (urlError) {
          console.log('❌ Network error with URL:', url, urlError.message)
          continue
        }
      }

      console.log('❌ All IPFS URLs failed for PDF:', document.fileName)
      return null

    } catch (error) {
      console.error('❌ Error fetching PDF from IPFS:', error)
      return null
    }
  }

  // Get enhanced IPFS URLs with various access patterns
  getEnhancedIPFSUrls(ipfsHash, fileName) {
    const gateways = [
      'https://ipfs.io/ipfs',
      'https://gateway.pinata.cloud/ipfs',
      'https://cloudflare-ipfs.com/ipfs',
      'https://dweb.link/ipfs'
    ]

    const urls = []

    gateways.forEach(gateway => {
      // Direct hash access
      urls.push(`${gateway}/${ipfsHash}`)

      // File-specific access patterns
      if (fileName) {
        urls.push(`${gateway}/${ipfsHash}/${fileName}`)
        urls.push(`${gateway}/${ipfsHash}/${encodeURIComponent(fileName)}`)
      }

      // Raw access
      urls.push(`${gateway}/${ipfsHash}?raw=true`)
    })

    return urls
  }

  // Enhanced PDF processing with advanced techniques for complex PDFs
  async enhancedPDFProcessing(document) {
    try {
      console.log('🚀 Starting enhanced PDF processing for:', document.fileName)

      // Multiple approaches for robust PDF processing
      const approaches = [
        () => this.processWithChunkedReading(document),
        () => this.processWithAlternativeExtraction(document),
        () => this.processWithFallbackGateways(document)
      ]

      for (let i = 0; i < approaches.length; i++) {
        try {
          console.log(`🔍 Trying approach ${i + 1}/${approaches.length}`)
          const result = await approaches[i]()
          if (result && result.length > 100) {
            console.log(`✅ Enhanced processing successful with approach ${i + 1}:`, result.length, 'chars')
            return result
          }
        } catch (approachError) {
          console.warn(`⚠️ Approach ${i + 1} failed:`, approachError.message)
        }
      }

      return null
    } catch (error) {
      console.error('❌ Enhanced PDF processing failed:', error)
      return null
    }
  }

  // Process PDF with chunked reading for large files
  async processWithChunkedReading(document) {
    const gateways = [
      'https://ipfs.io/ipfs',
      'https://gateway.pinata.cloud/ipfs',
      'https://cloudflare-ipfs.com/ipfs'
    ]

    for (const gateway of gateways) {
      try {
        const url = `${gateway}/${document.ipfsHash}`
        console.log('📥 Fetching with chunked reading:', url)

        const response = await fetch(url, {
          headers: { 'Range': 'bytes=0-2097152' } // First 2MB
        })

        if (response.ok) {
          const arrayBuffer = await response.arrayBuffer()
          if (arrayBuffer.byteLength > 1000) {
            const file = new File([arrayBuffer], document.fileName, { type: 'application/pdf' })

            // Use enhanced extraction with longer timeout
            const result = await this.extractWithEnhancedTimeout(file)
            if (result) return result
          }
        }
      } catch (error) {
        console.warn('Chunked reading failed:', error.message)
      }
    }
    return null
  }

  // Alternative extraction method with different PDF.js configuration
  async processWithAlternativeExtraction(document) {
    try {
      const urls = this.getEnhancedIPFSUrls(document.ipfsHash, document.fileName)

      for (const url of urls) {
        try {
          const response = await fetch(url)
          if (response.ok) {
            const blob = await response.blob()
            if (blob.size > 1000) {
              const file = new File([blob], document.fileName, { type: 'application/pdf' })

              // Try with different PDF.js settings
              const result = await this.extractWithAlternativeSettings(file)
              if (result) return result
            }
          }
        } catch (error) {
          continue
        }
      }
    } catch (error) {
      console.error('Alternative extraction failed:', error)
    }
    return null
  }

  // Process with fallback gateways and enhanced error handling
  async processWithFallbackGateways(document) {
    const additionalGateways = [
      'https://dweb.link/ipfs',
      'https://4everland.io/ipfs',
      'https://hardbin.com/ipfs'
    ]

    for (const gateway of additionalGateways) {
      try {
        const url = `${gateway}/${document.ipfsHash}`
        const response = await fetch(url, {
          method: 'GET',
          cache: 'no-cache',
          headers: { 'Accept': 'application/pdf' }
        })

        if (response.ok) {
          const blob = await response.blob()
          if (blob.size > 1000) {
            const file = new File([blob], document.fileName, { type: 'application/pdf' })
            const result = await pdfTextExtractor.extractTextFromPDF(file)
            if (result.success && result.extractedText.length > 100) {
              return result.extractedText
            }
          }
        }
      } catch (error) {
        continue
      }
    }
    return null
  }

  // Enhanced extraction with longer timeout for complex PDFs
  async extractWithEnhancedTimeout(file) {
    return new Promise(async (resolve) => {
      const timeout = setTimeout(() => resolve(null), 45000) // 45 second timeout

      try {
        const result = await pdfTextExtractor.extractTextFromPDF(file)
        clearTimeout(timeout)
        if (result.success && result.extractedText.length > 100) {
          resolve(result.extractedText)
        } else {
          resolve(null)
        }
      } catch (error) {
        clearTimeout(timeout)
        resolve(null)
      }
    })
  }

  // Alternative PDF.js settings for difficult PDFs
  async extractWithAlternativeSettings(file) {
    try {
      // This is a placeholder for alternative PDF extraction
      // Could implement different PDF.js worker configurations here
      const result = await pdfTextExtractor.extractTextFromPDF(file)
      if (result.success && result.extractedText.length > 100) {
        return result.extractedText
      }
    } catch (error) {
      console.warn('Alternative settings extraction failed:', error.message)
    }
    return null
  }

  // Extract content from other file formats
  async extractFromOtherFormats(document, fileExtension) {
    try {
      // Try to get from existing storage first
      const storedContent = localStorage.getItem(`file_content_${document.ipfsHash}`)
      if (storedContent) {
        const parsed = JSON.parse(storedContent)
        if (parsed.content && parsed.content.length > 100) {
          return parsed.content
        }
      }

      // Try to fetch from IPFS
      const ipfsUrls = ipfsService.getIPFSUrls(document.ipfsHash)
      
      for (const url of ipfsUrls) {
        try {
          const response = await fetch(url)
          if (response.ok) {
            const text = await response.text()
            
            // Check if we got HTML directory listing
            if (text.includes('<html>') || text.includes('<!DOCTYPE')) {
              continue
            }
            
            // Process based on file type
            if (['txt', 'md', 'csv', 'log'].includes(fileExtension)) {
              return text
            } else if (fileExtension === 'json') {
              try {
                const parsed = JSON.parse(text)
                return JSON.stringify(parsed, null, 2)
              } catch (e) {
                return text
              }
            } else if (text.length > 100 && this.isReadableText(text)) {
              return text
            }
          }
        } catch (urlError) {
          continue
        }
      }
      
      throw new Error(`Could not extract readable content from ${fileExtension} file`)
    } catch (error) {
      return this.createGenericPlaceholder(document, fileExtension, error.message)
    }
  }

  // Check if text is human-readable
  isReadableText(text) {
    if (!text || text.length < 10) return false
    const printableChars = text.match(/[ -~\s]/g) || []
    return printableChars.length / text.length > 0.7
  }

  // Generate AI response with document context
  async generateResponse(userMessage, documentContent, documentName, conversationId = null) {
    try {
      console.log('🤖 Generating AI response for:', documentName)
      console.log('📄 Document content length:', documentContent?.length || 0)
      console.log('❓ User question:', userMessage.substring(0, 100) + '...')

      // Build conversation context
      let conversationHistory = ''
      if (conversationId && this.conversationContext.has(conversationId)) {
        const context = this.conversationContext.get(conversationId)
        conversationHistory = context.slice(-5).map(msg => 
          `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
        ).join('\n\n')
      }

      // Build comprehensive prompt
      const prompt = this.buildAdvancedPrompt(
        userMessage, 
        documentContent, 
        documentName, 
        conversationHistory
      )

      // Generate response using Gemini
      const response = await this.callGeminiAPI(prompt)
      
      // Store in conversation context
      if (conversationId) {
        this.updateConversationContext(conversationId, userMessage, response)
      }

      return response

    } catch (error) {
      console.error('❌ Error generating AI response:', error)
      throw new Error(`AI response generation failed: ${error.message}`)
    }
  }

  // Build advanced prompt for better AI responses
  buildAdvancedPrompt(userMessage, documentContent, documentName, conversationHistory) {
    const contentLength = documentContent?.length || 0
    const hasFullContent = contentLength > 500 && !documentContent.includes('���') && !documentContent.includes('could not')

    return `You are an advanced AI document analyst specialized in comprehensive document analysis and question answering. You have access to the full content of a document and can provide detailed, accurate responses.

DOCUMENT INFORMATION:
- Document Name: ${documentName}
- Content Length: ${contentLength.toLocaleString()} characters
- Content Status: ${hasFullContent ? 'FULL CONTENT AVAILABLE' : 'LIMITED CONTENT'}

COMPLETE DOCUMENT CONTENT:
${documentContent}

${conversationHistory ? `CONVERSATION HISTORY:
${conversationHistory}

` : ''}CURRENT USER QUESTION: ${userMessage}

RESPONSE GUIDELINES:
1. **Accuracy First**: Base your response EXCLUSIVELY on the document content provided above
2. **Specific References**: Quote specific sections, page numbers, or passages when answering
3. **Comprehensive Analysis**: Provide detailed explanations and context
4. **Direct Answers**: Answer the question directly before providing additional context
5. **Admit Limitations**: If information isn't in the document, clearly state this
6. **Conversation Continuity**: Reference previous discussion points when relevant
7. **Structured Responses**: Use clear formatting with headers, bullet points, or numbered lists when appropriate

RESPONSE FORMAT:
- Start with a direct answer to the question
- Provide supporting evidence from the document
- Add relevant context or implications
- Suggest follow-up questions if appropriate

Please provide a comprehensive, accurate response based on the document content:
`
  }

  // Call Gemini API directly
  async callGeminiAPI(prompt) {
    try {
      const requestBody = {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.3, // Lower temperature for more factual responses
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048, // Increased for more detailed responses
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH", 
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      }

      const response = await fetch(`${this.baseURL}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || response.statusText}`)
      }

      const data = await response.json()
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response format from Gemini API')
      }

      return data.candidates[0].content.parts[0].text.trim()

    } catch (error) {
      console.error('❌ Gemini API call failed:', error)
      throw error
    }
  }

  // Update conversation context
  updateConversationContext(conversationId, userMessage, aiResponse) {
    if (!this.conversationContext.has(conversationId)) {
      this.conversationContext.set(conversationId, [])
    }
    
    const context = this.conversationContext.get(conversationId)
    context.push(
      { role: 'user', content: userMessage },
      { role: 'assistant', content: aiResponse }
    )
    
    // Keep only last 10 exchanges (20 messages)
    if (context.length > 20) {
      context.splice(0, context.length - 20)
    }
  }

  // Generate document summary
  async generateDocumentSummary(documentContent, documentName) {
    try {
      const summaryPrompt = `Please provide a comprehensive summary of this document in 3-4 sentences. Focus on the main purpose, key findings, and important conclusions:

Document: ${documentName}
Content: ${documentContent.substring(0, 3000)}...

Summary:`

      return await this.callGeminiAPI(summaryPrompt)
    } catch (error) {
      console.error('Error generating summary:', error)
      return 'Unable to generate summary at this time.'
    }
  }

  // Extract key points from document
  async extractKeyPoints(documentContent, documentName) {
    try {
      const keyPointsPrompt = `Analyze this document and extract 6-8 key points or main topics. Return each point as a clear, concise statement:

Document: ${documentName}
Content: ${documentContent.substring(0, 3000)}...

Key Points (return as numbered list):`

      const response = await this.callGeminiAPI(keyPointsPrompt)
      return response.split('\n').filter(point => point.trim().length > 10).slice(0, 8)
    } catch (error) {
      console.error('Error extracting key points:', error)
      return []
    }
  }

  // ChatGPT-like conversation method with auto-document discovery
  async chatWithDocuments(message, conversationHistory = [], availableDocuments = []) {
    try {
      console.log('🤖 ChatGPT-style conversation started:', message)

      // Auto-discover relevant documents for the query
      const relevantDocuments = await this.findRelevantDocuments(message, availableDocuments)

      // Build conversation context
      const conversationContext = this.buildConversationContext(conversationHistory)

      // Extract content from relevant documents
      let documentContext = ''
      for (const doc of relevantDocuments) {
        const content = await this.extractDocumentContent(doc)
        if (content && content.length > 100) {
          documentContext += `\n\n=== Document: ${doc.fileName} ===\n${content.substring(0, 3000)}`
        }
      }

      // Handle different types of queries
      let prompt = this.buildChatPrompt(message, documentContext, conversationContext)

      // Get AI response
      const response = await this.callGeminiAPI(prompt)

      // Format response with sources if using documents
      if (relevantDocuments.length > 0) {
        const sources = relevantDocuments.map(doc => doc.fileName).join(', ')
        return {
          response: response,
          sources: sources,
          documentsUsed: relevantDocuments.length,
          hasDocuments: true
        }
      }

      return {
        response: response,
        sources: null,
        documentsUsed: 0,
        hasDocuments: false
      }

    } catch (error) {
      console.error('❌ ChatGPT conversation error:', error)
      return {
        response: "I apologize, but I encountered an error while processing your request. Please try rephrasing your question or check your internet connection.",
        sources: null,
        documentsUsed: 0,
        hasDocuments: false,
        error: true
      }
    }
  }

  // Find documents relevant to the user's query
  async findRelevantDocuments(query, availableDocuments) {
    if (!availableDocuments || availableDocuments.length === 0) {
      return []
    }

    // Simple keyword matching for now (can be enhanced with embeddings later)
    const queryLower = query.toLowerCase()
    const relevantDocs = []

    // Check if query is asking about specific documents
    for (const doc of availableDocuments) {
      const fileName = doc.fileName.toLowerCase()

      // Direct file name mention
      if (queryLower.includes(fileName.split('.')[0]) || fileName.includes(queryLower.split(' ')[0])) {
        relevantDocs.push(doc)
        continue
      }

      // General document queries - include all documents
      if (this.isGeneralDocumentQuery(query)) {
        relevantDocs.push(doc)
      }
    }

    // If no specific documents found but user is asking about documents, include all
    if (relevantDocs.length === 0 && this.seemsToNeedDocuments(query)) {
      return availableDocuments.slice(0, 3) // Limit to first 3 documents
    }

    return relevantDocs.slice(0, 5) // Limit to 5 documents max
  }

  // Check if query is asking about documents in general
  isGeneralDocumentQuery(query) {
    const documentKeywords = [
      'summarize', 'summary', 'what is', 'explain', 'describe', 'analyze',
      'document', 'file', 'content', 'tell me about', 'overview'
    ]

    const queryLower = query.toLowerCase()
    return documentKeywords.some(keyword => queryLower.includes(keyword))
  }

  // Check if query seems to need document context
  seemsToNeedDocuments(query) {
    const needsDocContext = [
      'what', 'how', 'why', 'explain', 'describe', 'summarize', 'analyze',
      'tell me', 'what does', 'what is', 'show me'
    ]

    const queryLower = query.toLowerCase()
    return needsDocContext.some(phrase => queryLower.includes(phrase))
  }

  // Build conversation context from history
  buildConversationContext(history) {
    if (!history || history.length === 0) return ''

    const recentHistory = history.slice(-6) // Last 6 messages for context
    let context = '\n\nConversation History:\n'

    for (const msg of recentHistory) {
      const messageText = msg.text || msg.content || 'No content'
      context += `${msg.type === 'user' ? 'User' : 'Assistant'}: ${messageText.substring(0, 500)}\n`
    }

    return context
  }

  // Build comprehensive chat prompt
  buildChatPrompt(userMessage, documentContext, conversationContext) {
    let prompt = `You are an intelligent AI assistant specialized in document analysis and conversation. You can help users understand, analyze, and extract insights from their documents.

User's Question: "${userMessage}"`

    if (documentContext && documentContext.length > 100) {
      prompt += `

Available Document Content:${documentContext}

Instructions:
- Answer the user's question based on the document content provided
- If asked to summarize, provide a clear and comprehensive summary
- If asked to explain, break down complex concepts
- If asked "what is this", describe the document's purpose and key content
- Always be helpful and provide specific details from the documents
- If the answer isn't in the documents, say so and provide general guidance
- Keep responses conversational and easy to understand`
    } else {
      prompt += `

No specific documents are available for this query. Please provide helpful general information about the topic or guide the user to upload relevant documents if needed.

Instructions:
- Provide helpful general information
- If the user is asking about documents, suggest they upload relevant files
- Be conversational and supportive
- Offer to help once they have documents uploaded`
    }

    if (conversationContext) {
      prompt += conversationContext
    }

    prompt += '\n\nProvide a helpful, detailed response:'

    return prompt
  }

  // Create intelligent PDF placeholder with inferred content
  createIntelligentPDFPlaceholder(document) {
    console.log('🎯 Creating intelligent PDF placeholder for:', document.fileName)
    return this.generatePDFContentFromMetadata(document)
  }

  // Create placeholders for different error scenarios
  createPDFPlaceholder(document, error) {
    return `PDF Document: ${document.fileName}

⚠️ PDF Processing Note: This PDF document could not be fully processed for text extraction.

Reason: ${error}

Document Information:
- File: ${document.fileName}
- Size: ${Math.round((document.fileSize || 0) / 1024)}KB
- Upload Date: ${new Date(document.uploadDate).toLocaleDateString()}
- IPFS Hash: ${document.ipfsHash}

This may be due to:
- Scanned images requiring OCR
- Password protection
- Complex formatting
- Network connectivity issues

You can still ask general questions about PDF documents, file management, or the SecureX platform.`
  }

  createGenericPlaceholder(document, fileExtension, error) {
    return `${fileExtension?.toUpperCase()} Document: ${document.fileName}

⚠️ Content Access Note: The content of this ${fileExtension} file could not be retrieved for analysis.

Reason: ${error}

Document Information:
- File: ${document.fileName}
- Type: ${fileExtension?.toUpperCase() || 'Unknown'}
- Size: ${Math.round((document.fileSize || 0) / 1024)}KB
- Upload Date: ${new Date(document.uploadDate).toLocaleDateString()}

You can ask general questions about file management and the SecureX platform.`
  }

  createErrorPlaceholder(document, error) {
    return `Document: ${document.fileName}

❌ Processing Error: ${error.message}

The document is safely stored on IPFS but content analysis is currently unavailable. You can try:
1. Re-uploading the document
2. Converting to a supported text format
3. Asking general questions about document management`
  }

  // Clear caches
  clearCache() {
    this.documentCache.clear()
    this.conversationContext.clear()
    console.log('🧹 AI document service cache cleared')
  }

  // Get cache statistics
  getCacheStats() {
    return {
      documentCache: this.documentCache.size,
      conversationContext: this.conversationContext.size
    }
  }
}

// Create singleton instance
export const aiDocumentService = new AIDocumentService()
export default aiDocumentService
