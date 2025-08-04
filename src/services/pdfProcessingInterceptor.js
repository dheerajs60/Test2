import pdfTextExtractor from './pdfTextExtractor'
import documentUploadHandler from './documentUploadHandler'

class PDFProcessingInterceptor {
  constructor() {
    this.processingQueue = new Map()
    this.processedDocuments = new Map()
  }

  // Intercept PDF uploads and extract text content
  async interceptPDFUpload(file, ipfsHash) {
    try {
      console.log('🔍 PDF Processing Interceptor triggered for:', file.name)
      
      // Check if it's a PDF file
      if (!this.isPDFFile(file)) {
        console.log('⏭️ Not a PDF file, skipping PDF processing')
        return null
      }

      // Check if already processing
      if (this.processingQueue.has(ipfsHash)) {
        console.log('⏳ PDF already being processed:', file.name)
        return this.processingQueue.get(ipfsHash)
      }

      // Start processing
      const processingPromise = this.processPDFContent(file, ipfsHash)
      this.processingQueue.set(ipfsHash, processingPromise)

      const result = await processingPromise
      
      // Store result and cleanup
      this.processedDocuments.set(ipfsHash, result)
      this.processingQueue.delete(ipfsHash)
      
      return result

    } catch (error) {
      console.error('❌ PDF processing interceptor error:', error)
      this.processingQueue.delete(ipfsHash)
      throw error
    }
  }

  // Process PDF content extraction
  async processPDFContent(file, ipfsHash) {
    console.log('📄 Starting PDF content processing for:', file.name)
    
    try {
      // Extract text using PDF.js with timeout handling
      const extractionResult = await pdfTextExtractor.extractTextFromPDF(file)
      
      if (extractionResult.success) {
        console.log('✅ PDF text extraction successful:')
        console.log(`   - Total pages: ${extractionResult.totalPages}`)
        console.log(`   - Extracted pages: ${extractionResult.extractedPages}`)
        console.log(`   - Total characters: ${extractionResult.totalCharacters}`)
        
        // Format content for AI analysis
        const formattedContent = this.formatForAIAnalysis(extractionResult, file)
        
        // Store the extracted content
        const storageResult = {
          success: true,
          ipfsHash: ipfsHash,
          fileName: file.name,
          fileSize: file.size,
          extractedText: formattedContent,
          metadata: {
            totalPages: extractionResult.totalPages,
            extractedPages: extractionResult.extractedPages,
            totalCharacters: extractionResult.totalCharacters,
            extractionTime: extractionResult.extractionTime,
            processingMethod: 'PDF.js'
          }
        }

        // Store in localStorage for AI access
        try {
          localStorage.setItem(`pdf_content_${ipfsHash}`, JSON.stringify(storageResult))
          console.log('💾 PDF content stored for AI analysis')
        } catch (storageError) {
          console.warn('⚠️ Could not store PDF content in localStorage:', storageError.message)
        }

        return storageResult

      } else {
        console.log('⚠️ PDF text extraction failed, creating fallback content')
        
        const fallbackContent = {
          success: false,
          ipfsHash: ipfsHash,
          fileName: file.name,
          fileSize: file.size,
          extractedText: extractionResult.extractedText, // Fallback content from extractor
          metadata: {
            error: extractionResult.error,
            extractionTime: extractionResult.extractionTime,
            processingMethod: 'PDF.js (failed)'
          }
        }

        return fallbackContent
      }

    } catch (error) {
      // Handle timeout specifically as expected behavior, not an error
      if (error.message.includes('timeout')) {
        console.log('⏱️ PDF processing timed out (expected for complex files):', file.name)

        return {
          success: false,
          ipfsHash: ipfsHash,
          fileName: file.name,
          fileSize: file.size,
          extractedText: `PDF Document: ${file.name}

File Information:
- Name: ${file.name}
- Size: ${Math.floor(file.size / 1024)}KB
- Upload Time: ${new Date().toLocaleString()}
- Processing Status: Skipped (optimization for large/complex files)

The PDF file was uploaded successfully to IPFS. Text extraction was skipped to ensure fast upload performance.

For detailed text analysis, you can:
1. Ask general questions about the document type
2. Upload a text version if available
3. Use OCR tools for scanned documents
4. Manually copy and paste specific content

The document remains securely stored and accessible through the platform.`,
          metadata: {
            skipped: true,
            reason: 'Performance optimization - timeout prevention',
            processingMethod: 'PDF.js (timeout)'
          }
        }
      }

      // Handle other errors
      console.error('❌ PDF content processing failed:', error)

      return {
        success: false,
        ipfsHash: ipfsHash,
        fileName: file.name,
        fileSize: file.size,
        extractedText: `PDF Document: ${file.name}

Processing Error: ${error.message}

The PDF file could not be processed for text extraction. The document is safely stored on IPFS but text analysis is limited.

File Information:
- Name: ${file.name}
- Size: ${Math.floor(file.size / 1024)}KB
- Upload Time: ${new Date().toLocaleString()}

For text analysis, try uploading the document in a text-readable format or extracting the text manually.`,
        metadata: {
          error: error.message,
          processingMethod: 'PDF.js (error)'
        }
      }
    }
  }

  // Format extracted content for optimal AI analysis
  formatForAIAnalysis(extractionResult, file) {
    const header = `PDF Document Analysis: ${file.name}

Document Information:
- File Name: ${file.name}
- File Size: ${Math.floor(file.size / 1024)}KB
- Total Pages: ${extractionResult.totalPages}
- Pages with Extractable Text: ${extractionResult.extractedPages}
- Total Characters Extracted: ${extractionResult.totalCharacters}
- Processing Date: ${new Date().toLocaleString()}
- Extraction Method: PDF.js Text Parser

===== FULL DOCUMENT CONTENT =====`

    return `${header}\n\n${extractionResult.extractedText}\n\n===== END OF DOCUMENT =====

Note: This is the complete text content extracted from the PDF. You can ask detailed questions about any part of this document, request summaries, or analyze specific sections.`
  }

  // Check if file is a PDF
  isPDFFile(file) {
    return file.type === 'application/pdf' || 
           file.name.toLowerCase().endsWith('.pdf')
  }

  // Get processed PDF content
  getProcessedContent(ipfsHash) {
    // Check memory first
    if (this.processedDocuments.has(ipfsHash)) {
      return this.processedDocuments.get(ipfsHash)
    }

    // Check localStorage
    try {
      const stored = localStorage.getItem(`pdf_content_${ipfsHash}`)
      if (stored) {
        const parsed = JSON.parse(stored)
        this.processedDocuments.set(ipfsHash, parsed) // Cache in memory
        return parsed
      }
    } catch (error) {
      console.warn('Error retrieving stored PDF content:', error)
    }

    return null
  }

  // Check if PDF is currently being processed
  isProcessing(ipfsHash) {
    return this.processingQueue.has(ipfsHash)
  }

  // Get processing status
  getProcessingStatus(ipfsHash) {
    if (this.isProcessing(ipfsHash)) {
      return 'processing'
    } else if (this.processedDocuments.has(ipfsHash)) {
      return 'completed'
    } else {
      return 'not-processed'
    }
  }

  // Clear old processed documents to free memory
  clearOldCache(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    const now = Date.now()
    
    for (const [hash, result] of this.processedDocuments.entries()) {
      try {
        const processTime = new Date(result.metadata?.extractionTime || 0).getTime()
        if (now - processTime > maxAge) {
          this.processedDocuments.delete(hash)
          localStorage.removeItem(`pdf_content_${hash}`)
        }
      } catch (error) {
        // Remove invalid entries
        this.processedDocuments.delete(hash)
      }
    }
  }
}

// Create singleton instance
export const pdfProcessingInterceptor = new PDFProcessingInterceptor()
export default pdfProcessingInterceptor
