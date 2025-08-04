import googleAIService from './googleAIService'
import pdfTextExtractor from './pdfTextExtractor'
import { ipfsService } from './ipfsService'

class AIDocumentService {
  constructor() {
    this.conversationContext = new Map()
    this.documentCache = new Map()
    this.apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY || 'AIzaSyBJ_JUDbRQ4YUBvVZY0N6baICWNg8521ag'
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
          // Method 3: Try to fetch from IPFS and process
          extractedContent = await this.fetchAndProcessPDFFromIPFS(document)
        }

        if (!extractedContent) {
          // Method 4: Create a reasonable placeholder with available info
          extractedContent = this.createIntelligentPDFPlaceholder(document)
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

  // Fetch PDF from IPFS and process it
  async fetchAndProcessPDFFromIPFS(document) {
    try {
      const ipfsUrls = ipfsService.getIPFSUrls(document.ipfsHash)
      
      for (const url of ipfsUrls) {
        try {
          console.log('🔗 Fetching PDF from:', url)
          const response = await fetch(url)
          
          if (response.ok) {
            const blob = await response.blob()
            
            // Check if we got actual PDF content
            if (blob.type.includes('pdf') || blob.size > 1000) {
              const file = new File([blob], document.fileName, { type: 'application/pdf' })
              const pdfResult = await pdfTextExtractor.extractTextFromPDF(file)
              
              if (pdfResult.success && pdfResult.extractedText.length > 100) {
                return pdfResult.extractedText
              }
            }
          }
        } catch (urlError) {
          console.log('⚠️ Failed to fetch from URL:', url, urlError.message)
          continue
        }
      }
      
      throw new Error('Could not fetch or process PDF from any IPFS gateway')
    } catch (error) {
      console.error('❌ Error fetching PDF from IPFS:', error)
      return this.createPDFPlaceholder(document, error.message)
    }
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
    const hasFullContent = contentLength > 500 && !documentContent.includes('❌') && !documentContent.includes('could not')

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

  // Generate suggested questions
  async generateSuggestedQuestions(documentContent, documentName) {
    try {
      const questionsPrompt = `Based on this document, suggest 5 insightful questions that someone might want to ask about it. Make them specific and thought-provoking:

Document: ${documentName}
Content: ${documentContent.substring(0, 2000)}...

Suggested Questions (return as numbered list):`

      const response = await this.callGeminiAPI(questionsPrompt)
      return response.split('\n')
        .filter(q => q.trim().length > 10 && q.includes('?'))
        .slice(0, 5)
    } catch (error) {
      console.error('Error generating questions:', error)
      return []
    }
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
