import { ipfsService } from './ipfsService'

class GoogleAIService {
  constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY || 'AIzaSyBJ_JUDbRQ4YUBvVZY0N6baICWNg8521ag'
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent'
    this.documentCache = new Map()

    if (!this.apiKey) {
      console.warn('Google AI API key not found. Please set VITE_GOOGLE_AI_API_KEY environment variable.')
    }
  }

  // Extract text content from different file types
  async extractTextFromFile(file) {
    try {
      const fileType = file.type || this.getFileTypeFromName(file.name)
      
      if (fileType.includes('text/')) {
        return await file.text()
      } else if (fileType.includes('json')) {
        const content = await file.text()
        return JSON.stringify(JSON.parse(content), null, 2)
      } else if (fileType.includes('pdf')) {
        // For PDF files, we'll provide a placeholder text
        // In a real implementation, you'd use a PDF parsing library
        return `PDF Document: ${file.name}\n\nThis is a PDF document that has been uploaded to IPFS. The AI can discuss general document management and security concepts related to this file.`
      } else {
        return `Binary file: ${file.name}\n\nThis appears to be a binary file. The AI can help with questions about file management, IPFS storage, and security considerations for this type of content.`
      }
    } catch (error) {
      console.error('Error extracting text from file:', error)
      return `Document: ${file.name}\n\nUnable to extract text content, but the AI can still help with general questions about this document.`
    }
  }

  getFileTypeFromName(fileName) {
    const ext = fileName.split('.').pop()?.toLowerCase()
    const typeMap = {
      'txt': 'text/plain',
      'json': 'application/json',
      'md': 'text/markdown',
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    }
    return typeMap[ext] || 'application/octet-stream'
  }

  // Retrieve document content from IPFS
  async getDocumentContent(ipfsHash, fileName) {
    try {
      // Check cache first
      const cacheKey = `${ipfsHash}-${fileName}`
      if (this.documentCache.has(cacheKey)) {
        return this.documentCache.get(cacheKey)
      }

      console.log('Fetching document content from IPFS:', ipfsHash)
      
      // Get the IPFS URL
      const ipfsUrl = ipfsService.getIPFSUrl(ipfsHash)
      
      // Fetch the file
      const response = await fetch(ipfsUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch document: ${response.statusText}`)
      }

      // Create a File-like object from the response
      const blob = await response.blob()
      const file = new File([blob], fileName, { type: blob.type })
      
      // Extract text content
      const textContent = await this.extractTextFromFile(file)
      
      // Cache the content (with a reasonable size limit)
      if (textContent.length < 100000) { // Cache files under 100KB text
        this.documentCache.set(cacheKey, textContent)
      }
      
      return textContent
    } catch (error) {
      console.error('Error retrieving document content:', error)
      // Return a fallback content that still allows meaningful conversation
      return `Document: ${fileName} (IPFS: ${ipfsHash})\n\nThis document is stored on IPFS but content could not be retrieved at this moment. However, I can still help you with:\n- General questions about document security\n- IPFS storage best practices\n- SecureX platform features\n- Document management strategies`
    }
  }

  // Generate AI response using Google's Gemini API
  async generateResponse(userMessage, documentContent, documentName) {
    try {
      const prompt = this.buildPrompt(userMessage, documentContent, documentName)
      
      const requestBody = {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 1024,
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
        throw new Error(`Google AI API error: ${response.status} - ${errorData.error?.message || response.statusText}`)
      }

      const data = await response.json()
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        throw new Error('Invalid response format from Google AI API')
      }

      const aiResponse = data.candidates[0].content.parts[0].text
      return aiResponse.trim()

    } catch (error) {
      console.error('Error generating AI response:', error)
      
      // Provide a fallback response that's still helpful
      return this.generateFallbackResponse(userMessage, documentName, error.message)
    }
  }

  buildPrompt(userMessage, documentContent, documentName) {
    return `You are SecureX AI Assistant, an expert in document security, blockchain technology, and IPFS storage. You are analyzing a document titled "${documentName}" that is securely stored on IPFS.

DOCUMENT CONTENT:
${documentContent}

USER QUESTION: ${userMessage}

Instructions:
- Provide detailed, accurate answers based on the document content
- If the question relates to content not in the document, clearly state this
- Focus on security, privacy, and blockchain aspects when relevant
- Be helpful and informative while maintaining professional tone
- If discussing technical concepts, explain them clearly
- Always relate answers back to the SecureX platform's security benefits when appropriate

Please provide a comprehensive answer to the user's question:`
  }

  generateFallbackResponse(userMessage, documentName, errorMessage) {
    const fallbackResponses = {
      security: `I understand you're asking about security aspects of "${documentName}". While I'm experiencing connectivity issues with the AI service, I can tell you that SecureX ensures your documents are secured through: 1) IPFS decentralized storage, 2) Cryptographic hashing for integrity, 3) Blockchain-based access control, and 4) End-to-end encryption.`,
      
      summary: `For document "${documentName}", I'd typically provide a comprehensive summary. Currently experiencing AI connectivity issues, but I can share that SecureX documents are stored with full metadata including hash verification, timestamp records, and access permissions that ensure document authenticity and traceability.`,
      
      content: `I'd love to analyze the specific content of "${documentName}" for you. While the AI service is temporarily unavailable, your document remains securely stored on IPFS with cryptographic verification. The decentralized nature ensures availability and immutability of your content.`,
      
      default: `I'm experiencing temporary connectivity issues with the AI analysis service for "${documentName}". However, your document is safely stored on IPFS with full cryptographic integrity. The SecureX platform ensures your document remains accessible and tamper-proof through decentralized storage and blockchain verification.`
    }

    // Simple keyword matching for better fallback responses
    const message = userMessage.toLowerCase()
    if (message.includes('security') || message.includes('secure')) return fallbackResponses.security
    if (message.includes('summary') || message.includes('summarize')) return fallbackResponses.summary
    if (message.includes('content') || message.includes('what')) return fallbackResponses.content
    
    return fallbackResponses.default
  }

  // Clear document cache (useful for memory management)
  clearCache() {
    this.documentCache.clear()
    console.log('Document cache cleared')
  }

  // Get cache stats
  getCacheStats() {
    return {
      size: this.documentCache.size,
      keys: Array.from(this.documentCache.keys())
    }
  }
}

// Create singleton instance
export const googleAIService = new GoogleAIService()
export default googleAIService
