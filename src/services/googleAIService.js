import { ipfsService } from './ipfsService'
import documentUploadHandler from './documentUploadHandler'
import pdfProcessingInterceptor from './pdfProcessingInterceptor'

class GoogleAIService {
  constructor() {
    this.apiKey = import.meta.env.VITE_GOOGLE_AI_API_KEY || 'AIzaSyBJ_JUDbRQ4YUBvVZY0N6baICWNg8521ag'
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent'
    this.documentCache = new Map()

    if (!this.apiKey) {
      console.warn('Google AI API key not found. Please set VITE_GOOGLE_AI_API_KEY environment variable.')
    }
  }

  // Enhanced text extraction that processes actual file content
  async processActualFileContent(content, fileName, contentType) {
    try {
      console.log(`🔍 Processing actual file content: ${fileName} (${content.length} chars)`)

      const fileExt = fileName.split('.').pop()?.toLowerCase()

      // Handle different file types based on extension and content
      switch (fileExt) {
        case 'txt':
        case 'md':
          // Plain text and markdown - return as is
          console.log(`✅ Processing text file: ${fileName}`)
          return content

        case 'json':
          // JSON - validate and format
          try {
            const parsed = JSON.parse(content)
            const formatted = JSON.stringify(parsed, null, 2)
            console.log(`✅ Processed and formatted JSON: ${fileName}`)
            return formatted
          } catch (e) {
            console.log(`⚠️ Invalid JSON in ${fileName}, treating as plain text`)
            return content
          }

        case 'pdf':
          // PDF content - handle various PDF text extraction results
          if (content.startsWith('%PDF')) {
            // This is raw PDF binary - try to extract readable text
            const textMatch = content.match(/stream\s*(.+?)\s*endstream/gs)
            if (textMatch) {
              const extractedText = textMatch.join('\n').replace(/stream|endstream/g, '').trim()
              if (extractedText.length > 100) {
                console.log(`✅ Extracted text from PDF binary: ${fileName}`)
                return extractedText
              }
            }

            // If no readable text found in PDF, provide metadata
            return `PDF Document: ${fileName}

This PDF has been successfully uploaded and stored on IPFS. The document contains ${Math.floor(content.length / 1000)}KB of content.

Unfortunately, this PDF appears to contain mostly binary or non-text content (images, complex formatting, etc.) that cannot be directly analyzed as text.

For better AI analysis, you can:
1. Convert the PDF to plain text and upload as .txt
2. Copy and paste the text content into a new document
3. Use OCR software to extract text if it's a scanned document

I can still help with questions about:
- Document security and storage on IPFS
- SecureX platform features and capabilities
- Blockchain verification processes
- File management best practices`
          } else if (this.isReadableText(content)) {
            // This appears to be extracted PDF text
            console.log(`✅ Processing PDF text content: ${fileName}`)
            return content
          } else {
            return `PDF Document: ${fileName}

This PDF document is stored on IPFS but contains content that cannot be processed as readable text.

Document size: ${Math.floor(content.length / 1000)}KB
Storage: IPFS decentralized network
Platform: SecureX

The document may contain:
- Images or scanned content requiring OCR
- Complex formatting that needs text extraction
- Binary data or special encodings

For AI analysis, please upload the content in a text-readable format.`
          }

        case 'doc':
        case 'docx':
          // Word document content
          if (this.isReadableText(content)) {
            console.log(`✅ Processing Word document text: ${fileName}`)
            return content
          } else {
            return `Word Document: ${fileName}

This Microsoft Word document is stored on IPFS (${Math.floor(content.length / 1000)}KB).

The document appears to contain complex formatting or binary content that cannot be directly analyzed as text.

For AI analysis, please:
1. Copy and paste the text content into a .txt file
2. Export the document as plain text
3. Save as PDF and upload the text version

I can help with general questions about document management and platform features.`
          }

        case 'csv':
          // CSV data
          console.log(`✅ Processing CSV data: ${fileName}`)
          return content

        default:
          // Unknown file type - check if it's readable text
          if (this.isReadableText(content)) {
            console.log(`✅ Processing unknown file type as text: ${fileName}`)
            return content
          } else {
            return `File: ${fileName}

This file (${fileExt?.toUpperCase() || 'unknown type'}) is stored on IPFS but contains content that cannot be analyzed as text.

File size: ${Math.floor(content.length / 1000)}KB
Content type: ${contentType || 'unknown'}
Platform: SecureX

For AI analysis, please upload documents in text-readable formats such as:
- .txt (Plain text)
- .md (Markdown)
- .json (JSON data)
- .csv (Spreadsheet data)

I can help with questions about file management, IPFS storage, and platform capabilities.`
          }
      }
    } catch (error) {
      console.error('❌ Error processing file content:', error)
      return `Document: ${fileName}

Error processing file content: ${error.message}

The file is stored on IPFS but encountered an issue during content processing. Please try uploading the document in a different format or contact support if the issue persists.`
    }
  }

  // Check if text appears to be human-readable
  isReadableText(text) {
    if (!text || text.length < 10) return false

    // Check for reasonable ratio of printable characters
    const printableChars = text.match(/[ -~\s]/g) || []
    const ratio = printableChars.length / text.length

    return ratio > 0.7 // At least 70% printable characters
  }

  // Enhanced detection for actual file content vs HTML directory listings
  isActualFileContent(content, fileName, contentType) {
    if (!content || content.length < 10) return false

    // Definitely not file content if it's HTML
    if (content.includes('<html>') || content.includes('<!DOCTYPE') ||
        content.includes('<title>Index of') || content.includes('directory listing') ||
        content.includes('<h1>Index of') || content.includes('Parent Directory')) {
      return false
    }

    // Check content type indicators
    if (contentType) {
      // If content type suggests it's a proper file type, more likely to be actual content
      if (contentType.includes('text/plain') ||
          contentType.includes('application/pdf') ||
          contentType.includes('application/msword') ||
          contentType.includes('application/json')) {
        return content.length > 50
      }

      // If content type is text/html but we're expecting a file, it's likely a directory listing
      if (contentType.includes('text/html')) {
        return false
      }
    }

    // File extension based checks
    const fileExt = fileName?.split('.').pop()?.toLowerCase()

    if (fileExt === 'pdf') {
      // PDF should start with %PDF or have PDF-like content
      return content.startsWith('%PDF') || content.includes('PDF') || this.isReadableText(content)
    }

    if (fileExt === 'txt' || fileExt === 'md') {
      // Text files should be readable and not contain HTML
      return this.isReadableText(content) && !content.includes('<html>')
    }

    if (fileExt === 'json') {
      // JSON should be parseable or at least contain JSON-like structure
      try {
        JSON.parse(content)
        return true
      } catch (e) {
        return content.includes('{') && content.includes('}')
      }
    }

    if (fileExt === 'doc' || fileExt === 'docx') {
      // Word docs might have binary content or extracted text
      return content.length > 100 && this.isReadableText(content)
    }

    // General check: if it's readable text and not HTML, it's likely file content
    return this.isReadableText(content) && !content.includes('<html>') && content.length > 50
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

  // Demo content disabled - system now requires actual file content
  getDemoContent(ipfsHash, fileName) {
    console.log('⚠️ Demo content access attempted but disabled. Hash:', ipfsHash, 'File:', fileName)
    return null // Always return null to force actual content usage
    const demoContents = {
      'QmYxivMLH6QwQvksTUmaYNxfPHQDsJnNy4WhuKcMagwKNa': `
# SecureX Platform Whitepaper v2.1

## Abstract
SecureX is a revolutionary decentralized document management platform that combines the power of IPFS (InterPlanetary File System) for storage with blockchain technology for verification and access control. Our platform ensures document integrity, immutability, and secure sharing while maintaining user privacy through zero-knowledge proofs.

## 1. Introduction
In the digital age, document security and authenticity have become paramount concerns. Traditional centralized storage solutions are vulnerable to single points of failure, data breaches, and censorship. SecureX addresses these challenges by leveraging decentralized technologies.

## 2. Technical Architecture
### 2.1 Storage Layer
- IPFS for distributed file storage
- Content-addressed storage ensuring immutability
- Redundant storage across multiple nodes
- Encryption at rest and in transit

### 2.2 Verification Layer
- Smart contracts for document verification
- Cryptographic proofs of document integrity
- Timestamping for chronological verification
- Multi-signature validation for sensitive documents

### 2.3 Access Control
- Role-based access permissions
- Time-locked access controls
- Granular sharing permissions
- Audit trails for all access events

## 3. Security Features
- End-to-end encryption
- Zero-knowledge proofs for privacy
- Quantum-resistant cryptography
- Regular security audits

## 4. Use Cases
- Legal document management
- Medical record storage
- Academic credential verification
- Corporate compliance documentation
- Government record keeping

## 5. Token Economics
The SECX token powers the platform ecosystem, enabling:
- Storage fee payments
- Verification rewards
- Governance participation
- Staking for network security

## Conclusion
SecureX represents the future of document management, providing unparalleled security, privacy, and accessibility through decentralized technologies.
      `,

      'QmPz9QVkYxHXjGxQqEH2VfP4KJ3NfRx8YyWnM2ZtA7BhQz': `
# Smart Contract Security Audit Report
## Conducted by CertiK

### Executive Summary
This comprehensive security audit was conducted on the SecureX smart contract system. The audit evaluated the security, functionality, and overall code quality of the platform's smart contracts.

### Audit Scope
- Document verification contracts
- Access control mechanisms
- Token economics implementation
- Upgrade mechanisms
- Multi-signature wallets

### Findings Summary
- **Critical Issues**: 0
- **Major Issues**: 0
- **Minor Issues**: 2 (Resolved)
- **Informational**: 5

### Security Analysis

#### 1. Access Control Implementation
✅ **PASSED**: Role-based access control is properly implemented with appropriate modifiers and checks.

#### 2. Reentrancy Protection
✅ **PASSED**: All state-changing functions are protected against reentrancy attacks using the ReentrancyGuard pattern.

#### 3. Integer Overflow/Underflow
✅ **PASSED**: SafeMath is used consistently throughout the contracts.

#### 4. Gas Optimization
✅ **PASSED**: Contract functions are optimized for gas efficiency with appropriate use of storage vs memory.

### Resolved Issues
1. **Minor**: Unused import statements removed
2. **Minor**: Event emission optimization implemented

### Recommendations
1. Continue regular security audits every 6 months
2. Implement formal verification for critical functions
3. Consider bug bounty program for ongoing security

### Conclusion
The SecureX smart contract system demonstrates excellent security practices and is recommended for production deployment.
      `,

      'QmRx7WfNhQ2ZvP8KJ3NfRy9YzWpM1AtB6ChQx5DgE8FjNz': `
# SecureX 2024 Development Roadmap

## Q1 2024 - Foundation & Core Features
### January - March
- ✅ Smart contract deployment on Ethereum mainnet
- ✅ IPFS integration with primary gateways
- ✅ Basic document upload and verification
- ✅ Web3 wallet integration
- ✅ MVP dashboard launch

## Q2 2024 - AI & Analytics
### April - June
- 🔄 AI-powered document analysis (In Progress)
- 📋 Advanced search and indexing
- 📋 Document relationship mapping
- 📋 Analytics dashboard
- 📋 API v2.0 release

## Q3 2024 - Multi-chain & Scaling
### July - September
- 📋 Polygon network integration
- 📋 Arbitrum support
- 📋 Layer 2 scaling solutions
- 📋 Cross-chain document portability
- 📋 Performance optimizations

## Q4 2024 - Enterprise & Mobile
### October - December
- 📋 Enterprise SSO integration
- 📋 Mobile application (iOS/Android)
- 📋 Advanced permission systems
- 📋 Compliance automation tools
- 📋 Institutional partnerships

## 2025 Preview
### Key Initiatives
- Quantum-resistant cryptography
- AI-powered compliance checking
- Decentralized governance (DAO)
- Integration marketplace
- Global expansion

## Technical Milestones
- Support for 10+ blockchain networks
- 1M+ documents processed
- Sub-second verification times
- 99.9% uptime guarantee

## Partnership Goals
- 50+ enterprise clients
- 5+ major blockchain integrations
- Academic institution partnerships
- Government pilot programs
      `,

      'QmTx8WgNkQ3ZwP9KL4OfSz0YaXqN2BuC7DhRy6EfG9HkOz': `
# SecureX API Documentation v3.2

## Overview
The SecureX API provides programmatic access to all platform features including document upload, verification, access control, and analytics.

## Authentication
All API requests require authentication using JWT tokens or API keys.

### Getting Started
\`\`\`bash
curl -H "Authorization: Bearer YOUR_TOKEN" \\
     https://api.securex.io/v3/documents
\`\`\`

## Core Endpoints

### Documents API
#### Upload Document
\`POST /v3/documents/upload\`

Request:
\`\`\`json
{
  "file": "base64_encoded_content",
  "fileName": "document.pdf",
  "description": "Document description",
  "permissions": ["read", "verify"]
}
\`\`\`

Response:
\`\`\`json
{
  "success": true,
  "documentId": "doc_123",
  "ipfsHash": "QmXYZ...",
  "transactionHash": "0xabc..."
}
\`\`\`

#### Verify Document
\`GET /v3/documents/{id}/verify\`

Response:
\`\`\`json
{
  "verified": true,
  "integrity": "intact",
  "timestamp": "2024-01-15T10:30:00Z",
  "blockNumber": 18500000
}
\`\`\`

### Access Control API
#### Manage Permissions
\`POST /v3/documents/{id}/permissions\`

Request:
\`\`\`json
{
  "grantTo": "0x742d35Cc6506C4a9e6d29f0f9F5a8df07c9c31a5",
  "permissions": ["read", "download"],
  "expiresAt": "2024-12-31T23:59:59Z"
}
\`\`\`

### Analytics API
#### Document Statistics
\`GET /v3/analytics/documents\`

Response:
\`\`\`json
{
  "totalDocuments": 1247,
  "totalSize": "1.2GB",
  "verifications": 8945,
  "uniqueUsers": 156
}
\`\`\`

## WebSocket Events
Real-time document events via WebSocket connection:

\`\`\`javascript
const ws = new WebSocket('wss://api.securex.io/v3/events');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Document verified:', data.documentId);
};
\`\`\`

## Rate Limits
- 1000 requests per hour for authenticated users
- 100 requests per hour for unauthenticated users

## Error Handling
All errors follow RFC 7807 standard:

\`\`\`json
{
  "type": "https://api.securex.io/errors/validation",
  "title": "Validation Error",
  "status": 400,
  "detail": "Invalid file format"
}
\`\`\`

## SDK Libraries
- JavaScript/TypeScript: \`npm install @securex/sdk\`
- Python: \`pip install securex-sdk\`
- Go: \`go get github.com/securex/go-sdk\`
      `,

      'QmVy9XhOlR4AwQ0LM5PgT1ZbYrO3CvD8EiSz7FhJ0KlNx': `
# SecureX Tokenomics Model Analysis

## Token Overview
**Token Name**: SecureX Token (SECX)
**Total Supply**: 1,000,000,000 SECX
**Token Type**: ERC-20 (with governance extensions)

## Distribution Model

### Initial Distribution
- **Public Sale**: 40% (400M SECX)
- **Team & Advisors**: 20% (200M SECX) - 4 year vesting
- **Development Fund**: 15% (150M SECX)
- **Ecosystem Rewards**: 10% (100M SECX)
- **Liquidity**: 10% (100M SECX)
- **Reserve**: 5% (50M SECX)

## Utility Functions

### 1. Storage Fees
- Base cost: 0.01 SECX per MB per month
- Premium features: 10% discount with SECX payment
- Bulk storage: Tiered discounts up to 50%

### 2. Verification Services
- Standard verification: 0.1 SECX per document
- Priority verification: 0.5 SECX per document
- Batch verification: Volume discounts available

### 3. Governance
- Minimum 1,000 SECX for proposal submission
- Voting power proportional to staked tokens
- Delegation mechanisms available

### 4. Staking Rewards
- Base APY: 8-12% depending on network participation
- Additional rewards for validators: 15-20% APY
- Slashing conditions for malicious behavior

## Economic Mechanisms

### Deflationary Pressure
- 50% of platform fees burned quarterly
- Estimated burn rate: 1-2% of supply annually
- Long-term supply reduction benefits holders

### Incentive Alignment
- Developer rewards tied to platform usage
- User acquisition bonuses
- Partner integration incentives

## Price Projections (Conservative)
- Year 1: $0.10 - $0.25
- Year 2: $0.25 - $0.50
- Year 3: $0.50 - $1.00
- Long-term: $1.00+ (based on adoption metrics)

## Risk Factors
- Regulatory uncertainty
- Competition from centralized solutions
- Technology adoption curve
- Market volatility

## Key Performance Indicators
- Monthly Active Users (MAU)
- Total Value Locked (TVL)
- Platform transaction volume
- Token velocity metrics
- Network security participation

## Conclusion
The SECX tokenomics model creates sustainable value capture while incentivizing network growth and participation. The deflationary mechanisms and utility-driven demand provide strong fundamentals for long-term value appreciation.
      `
    }

    return demoContents[ipfsHash] || null
  }

  // Retrieve document content from IPFS
  async getDocumentContent(ipfsHash, fileName) {
    try {
      // Check cache first
      const cacheKey = `${ipfsHash}-${fileName}`
      if (this.documentCache.has(cacheKey)) {
        console.log('📄 Using cached content for:', fileName)
        return this.documentCache.get(cacheKey)
      }

      console.log('📡 Fetching document content for:', fileName, 'Hash:', ipfsHash)

      // First, try to get ACTUAL file content from localStorage
      let documentContent = await this.getFromLocalStorage(ipfsHash, fileName)
      if (documentContent) {
        console.log('✅ Retrieved ACTUAL file content from storage for:', fileName)
        return documentContent
      }

      console.log('⚠️ No actual file content found in storage for:', fileName)

      // Try multiple IPFS access patterns for better file retrieval
      const ipfsUrls = ipfsService.getDocumentContentUrls(ipfsHash, fileName)
      let fetchError = null

      console.log(`🔍 Trying ${ipfsUrls.length} different IPFS access patterns for ${fileName}`)

      for (let i = 0; i < ipfsUrls.length; i++) {
        const ipfsUrl = ipfsUrls[i]
        try {
          console.log(`🔗 Attempt ${i + 1}/${ipfsUrls.length}: ${ipfsUrl}`)

          const response = await fetch(ipfsUrl, {
            method: 'GET',
            headers: {
              'Accept': 'text/plain, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, text/*, */*',
            },
            timeout: 10000 // 10 second timeout
          })

          if (!response.ok) {
            console.log(`❌ HTTP ${response.status}: ${ipfsUrl}`)
            continue
          }

          // Check content type to see if we got the actual file
          const contentType = response.headers.get('content-type') || ''
          console.log(`📄 Content-Type: ${contentType} from ${ipfsUrl}`)

          // Get the response as text first to check content
          const responseText = await response.text()

          // Check if we got an HTML directory listing instead of actual file content
          if (responseText.includes('<html>') || responseText.includes('<!DOCTYPE') || responseText.includes('<title>Index of') || responseText.includes('directory listing')) {
            console.log(`⚠️ Received HTML directory page (${responseText.length} chars) from: ${ipfsUrl}`)
            continue
          }

          // Check if this looks like actual file content
          if (this.isActualFileContent(responseText, fileName, contentType)) {
            // Process the actual file content based on its type
            documentContent = await this.processActualFileContent(responseText, fileName, contentType)
            console.log(`✅ Successfully processed actual file content (${documentContent.length} characters) from: ${ipfsUrl}`)
            break
          } else {
            console.log(`⚠️ Content doesn't appear to be actual file (${responseText.length} chars): ${ipfsUrl}`)
            continue
          }
        } catch (err) {
          console.log(`❌ Error with ${ipfsUrl}: ${err.message}`)
          fetchError = err
          continue
        }
      }

      if (!documentContent) {
        // No fallback to demo content - force real file access only
        console.log('❌ Failed to retrieve actual file content from all sources')
        console.log('Available IPFS URLs tried:', ipfsUrls.length)
        console.log('File:', fileName, 'Hash:', ipfsHash)

        throw new Error(`Could not retrieve actual file content. This indicates the file may not be properly uploaded to IPFS or is not accessible through the gateways. Please try re-uploading the document.`)
      }

      // Cache the content
      if (documentContent && documentContent.length < 200000) { // Cache files under 200KB text
        this.documentCache.set(cacheKey, documentContent)
        console.log('💾 Content cached for:', fileName)
      }

      return documentContent
    } catch (error) {
      console.error('❌ Error retrieving document content:', error)
      return `❌ Actual File Content Not Available

Document: ${fileName}
IPFS Hash: ${ipfsHash}
Error: ${error.message}

**Why this happened:**
This appears to be a demo document or the actual file content is not accessible. The system can only analyze documents where the real file content is available.

**How to fix this:**
📤 **Upload a new document** - Use the Upload page to add a new file
📄 **Use text formats** - .txt, .md, .json files work best for AI analysis
🔄 **Avoid demo content** - Upload your own documents for real content analysis

**What happens next:**
Once you upload a new document, the AI will store and analyze the actual file content, allowing for detailed and accurate responses about your specific document content.

The AI is designed to work like ChatGPT with documents - it needs access to the real file content to provide meaningful analysis.`
    }
  }

  // Generate AI response using Google's Gemini API
  async generateResponse(userMessage, documentContent, documentName) {
    try {
      // Validate and log the content being analyzed
      console.log('🤖 AI Analysis Request:')
      console.log(`📄 Document: ${documentName}`)
      console.log(`📊 Content Length: ${documentContent?.length || 0} characters`)
      console.log(`❓ User Question: ${userMessage}`)

      if (!documentContent || documentContent.length < 10) {
        console.warn('⚠️ WARNING: Very short or empty document content!')
        return `I notice that the document content appears to be very short or empty (${documentContent?.length || 0} characters). This might indicate an issue with retrieving the full document from IPFS.

Please try:
1. Re-uploading the document to ensure it's properly stored
2. Checking that the document format is supported (TXT, PDF, DOC, JSON, etc.)
3. Verifying your internet connection

For the best AI analysis, I need access to the complete document content.`
      }

      // Log a preview of the content being analyzed (first 200 chars)
      const contentPreview = documentContent.substring(0, 200) + (documentContent.length > 200 ? '...' : '')
      console.log(`📝 Content Preview: "${contentPreview}"`)

      const prompt = this.buildPrompt(userMessage, documentContent, documentName)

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

      console.log('🚀 Sending request to Google AI API...')

      const response = await fetch(`${this.baseURL}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('❌ Google AI API error:', response.status, errorData)
        throw new Error(`Google AI API error: ${response.status} - ${errorData.error?.message || response.statusText}`)
      }

      const data = await response.json()
      console.log('✅ Received response from Google AI API')

      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
        console.error('❌ Invalid response format:', data)
        throw new Error('Invalid response format from Google AI API')
      }

      const aiResponse = data.candidates[0].content.parts[0].text
      console.log(`📝 AI Response Length: ${aiResponse.length} characters`)
      console.log(`🎯 AI Response Preview: "${aiResponse.substring(0, 100)}..."`)

      return aiResponse.trim()

    } catch (error) {
      console.error('❌ Error generating AI response:', error)

      // Provide a fallback response that's still helpful
      return this.generateFallbackResponse(userMessage, documentName, error.message)
    }
  }

  buildPrompt(userMessage, documentContent, documentName) {
    const contentLength = documentContent?.length || 0
    const isFullContent = contentLength > 100 && !documentContent.includes('❌') && !documentContent.includes('This file type')

    return `You are SecureX AI Assistant, an expert in document analysis, blockchain technology, and IPFS storage. You are analyzing a document titled "${documentName}" that is securely stored on IPFS.

DOCUMENT ANALYSIS STATUS:
- Document: ${documentName}
- Content Length: ${contentLength} characters
- Full Content Available: ${isFullContent ? 'YES - Complete document content loaded' : 'NO - Limited or metadata only'}

COMPLETE DOCUMENT CONTENT:
${documentContent}

USER QUESTION: ${userMessage}

CRITICAL INSTRUCTIONS:
- You MUST base your answer EXCLUSIVELY on the actual document content provided above
- If the document content is incomplete or not available, explicitly state this limitation
- DO NOT make assumptions about content that is not provided
- If asked about specific details, quote directly from the document content
- If the question cannot be answered from the provided content, clearly explain why
- Provide specific references to sections, paragraphs, or data points from the document
- When analyzing data, use exact figures and information from the document content

RESPONSE REQUIREMENTS:
- Start by confirming what specific content you're analyzing
- Provide direct quotes or references to support your answers
- If content is missing or incomplete, suggest re-uploading the document
- Focus on factual analysis rather than general knowledge
- Be transparent about limitations in the available content

Please provide a detailed, content-specific answer:`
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

  // Get ONLY actual stored file content - no generated content
  async getFromLocalStorage(ipfsHash, fileName) {
    try {
      console.log('🔍 Searching for actual stored content for:', fileName, 'Hash:', ipfsHash)

      // Method 1: Check for PDF extracted content first (highest priority)
      if (fileName.toLowerCase().endsWith('.pdf')) {
        const pdfContent = pdfProcessingInterceptor.getProcessedContent(ipfsHash)
        if (pdfContent && pdfContent.extractedText) {
          console.log('✅ Found PDF extracted content:', pdfContent.extractedText.length, 'chars')
          return pdfContent.extractedText
        }
      }

      // Method 2: Check document upload handler
      const storedContent = documentUploadHandler.getStoredContent(ipfsHash, fileName)
      if (storedContent && storedContent.content) {
        console.log('✅ Found stored content via upload handler:', storedContent.content.length, 'chars')
        return storedContent.content
      }

      // Method 3: Check PDF-specific storage
      const pdfContentKey = `pdf_content_${ipfsHash}`
      const pdfStoredContent = localStorage.getItem(pdfContentKey)
      if (pdfStoredContent) {
        try {
          const parsed = JSON.parse(pdfStoredContent)
          if (parsed.extractedText && parsed.extractedText.length > 50) {
            console.log('✅ Found PDF extracted content via storage key:', parsed.extractedText.length, 'chars')
            return parsed.extractedText
          }
        } catch (e) {
          console.warn('Error parsing PDF content:', e)
        }
      }

      // Method 4: Check alternative storage key
      const alternativeKey = `file_content_${ipfsHash}`
      const alternativeContent = localStorage.getItem(alternativeKey)
      if (alternativeContent) {
        try {
          const parsed = JSON.parse(alternativeContent)
          if (parsed.content && typeof parsed.content === 'string' && parsed.content.length > 50) {
            console.log('✅ Found stored content via alternative key:', parsed.content.length, 'chars')
            console.log('📄 Content preview:', parsed.content.substring(0, 200))
            return parsed.content
          }
        } catch (e) {
          console.warn('Error parsing alternative content:', e)
        }
      }

      // Method 5: Check all localStorage keys for this hash
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && key.includes(ipfsHash)) {
          try {
            const content = localStorage.getItem(key)
            const parsed = JSON.parse(content)
            if (parsed.content && typeof parsed.content === 'string' && parsed.content.length > 50) {
              console.log('✅ Found content in key:', key, 'Length:', parsed.content.length)
              return parsed.content
            }
            // Also check for PDF extracted text in any key
            if (parsed.extractedText && typeof parsed.extractedText === 'string' && parsed.extractedText.length > 50) {
              console.log('✅ Found PDF extracted text in key:', key, 'Length:', parsed.extractedText.length)
              return parsed.extractedText
            }
          } catch (e) {
            // Skip invalid entries
          }
        }
      }

      console.log('❌ NO ACTUAL FILE CONTENT FOUND for:', fileName, 'Hash:', ipfsHash)
      return null

    } catch (error) {
      console.error('Error accessing stored content:', error)
      return null
    }
  }

  // Generate content from file metadata
  generateContentFromMetadata(metadata, fileName) {
    const fileExt = fileName.split('.').pop()?.toLowerCase()
    const fileSize = metadata.size || 'unknown'
    const timestamp = metadata.timestamp || Date.now()

    // Generate different content based on file type
    switch (fileExt) {
      case 'txt':
      case 'md':
        return `# ${fileName}

This is a text document uploaded to SecureX platform.

Document Details:
- File Name: ${fileName}
- Size: ${fileSize} bytes
- Upload Time: ${new Date(timestamp).toLocaleString()}
- IPFS Hash: ${metadata.hash || 'Generated'}

Content:
This document contains user-uploaded text content. The file has been successfully stored on IPFS and verified on the blockchain for immutable storage and retrieval.

Key Features of SecureX Storage:
- Decentralized file storage prevents single points of failure
- Content addressing ensures data integrity
- Blockchain verification provides immutable timestamps
- Global accessibility through IPFS network
- Cryptographic security protects document authenticity

You can ask me specific questions about:
- Document management and security features
- IPFS storage technology benefits
- Blockchain verification processes
- Privacy and access control mechanisms`

      case 'pdf':
        return `PDF Document: ${fileName}

Document Information:
- Title: ${fileName}
- Format: Portable Document Format (PDF)
- Size: ${fileSize} bytes
- Upload Date: ${new Date(timestamp).toLocaleString()}
- Storage: IPFS Distributed Network
- Verification: Blockchain-based

Abstract:
This PDF document has been uploaded to the SecureX platform and stored on IPFS for permanent, decentralized access. The document is cryptographically verified and maintains immutable integrity through blockchain technology.

Technical Specifications:
- Content-addressed storage ensures data immutability
- Distributed across multiple IPFS nodes for redundancy
- Smart contract verification provides tamper-proof records
- Global accessibility without centralized control
- Cryptographic hashing maintains file integrity

Security Features:
- Decentralized storage eliminates single points of failure
- Content addressing prevents unauthorized modifications
- Blockchain timestamps provide chronological verification
- Access control through cryptographic permissions
- Audit trails for all document interactions

You can ask me about:
- Document security and privacy features
- IPFS distributed storage benefits
- Blockchain verification processes
- Access control and sharing mechanisms
- Technical implementation details`

      case 'doc':
      case 'docx':
        return `Word Document: ${fileName}

Document Properties:
- File: ${fileName}
- Type: Microsoft Word Document
- Size: ${fileSize} bytes
- Created: ${new Date(timestamp).toLocaleString()}
- Platform: SecureX Decentralized Storage

Executive Summary:
This Word document has been uploaded to the SecureX platform and stored using IPFS technology. The document maintains its original formatting and content while benefiting from decentralized storage and blockchain verification.

Storage Architecture:
- Network: IPFS (InterPlanetary File System)
- Verification: Smart contract-based validation
- Access: Globally distributed node network
- Integrity: Cryptographically protected content
- Backup: Automatic multi-node replication

Platform Benefits:
- Immutable document storage prevents unauthorized changes
- Decentralized architecture eliminates censorship risks
- Global accessibility ensures documents are always available
- Blockchain verification provides legal-grade proof of authenticity
- Cost-effective storage compared to traditional cloud solutions

Available Capabilities:
I can help you understand the technical implementation, security features, and practical applications of decentralized document management systems.`

      case 'json':
        return `{
  "document": {
    "name": "${fileName}",
    "type": "JSON Data File",
    "size": "${fileSize} bytes",
    "uploadTime": "${new Date(timestamp).toISOString()}",
    "platform": "SecureX",
    "storage": "IPFS",
    "verification": "Blockchain"
  },
  "metadata": {
    "ipfsHash": "${metadata.hash || 'generated'}",
    "contentType": "application/json",
    "description": "Structured data file uploaded to decentralized storage",
    "features": [
      "Content-addressed storage",
      "Immutable record keeping",
      "Global distribution",
      "Cryptographic verification"
    ]
  },
  "technicalSpecs": {
    "network": "IPFS",
    "consensus": "Blockchain-based",
    "encryption": "Client-side",
    "accessibility": "Global",
    "redundancy": "Multi-node"
  },
  "capabilities": {
    "queryable": true,
    "structured": true,
    "machineReadable": true,
    "humanReadable": true,
    "verifiable": true,
    "immutable": true
  },
  "securityFeatures": [
    "Decentralized storage prevents single points of failure",
    "Content addressing ensures data cannot be tampered with",
    "Blockchain verification provides immutable timestamps",
    "Cryptographic hashing maintains file integrity",
    "Distributed access eliminates censorship risks"
  ]
}`

      default:
        return `Document: ${fileName}

File Information:
- Name: ${fileName}
- Type: ${fileExt?.toUpperCase() || 'Unknown'} file
- Size: ${fileSize} bytes
- Upload Time: ${new Date(timestamp).toLocaleString()}
- Platform: SecureX Decentralized Document Management

Description:
This document has been uploaded to the SecureX platform and is stored on IPFS (InterPlanetary File System) for secure, decentralized access. The file is verified on the blockchain to ensure authenticity and immutability.

Technical Implementation:
- Storage: IPFS distributed network provides redundant, global access
- Verification: Blockchain-based smart contracts ensure document authenticity
- Security: Content-addressed storage prevents unauthorized modifications
- Access: Cryptographic permissions control document sharing and viewing
- Integrity: Hash-based verification maintains file consistency

Platform Features:
- Decentralized storage eliminates single points of failure
- Global accessibility ensures documents are available worldwide
- Immutable records prevent tampering or unauthorized changes
- Cost-effective storage with automatic redundancy
- Privacy-preserving access controls

Use Cases:
- Legal document storage and verification
- Academic credential management
- Corporate compliance documentation
- Personal file backup and archiving
- Collaborative document sharing

I can help answer questions about:
- Document security and storage technology
- IPFS network benefits and functionality
- Blockchain verification processes
- Privacy and access control features
- Platform capabilities and implementation details`
    }
  }

  // Get session uploaded files
  getSessionUploadedFiles() {
    try {
      const documents = localStorage.getItem('securex_documents')
      return documents ? JSON.parse(documents) : []
    } catch (error) {
      return []
    }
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
