import * as pdfjsLib from 'pdfjs-dist'

// Configure PDF.js worker with multiple fallback strategies
const workerSources = [
  // Try bundled worker first (most reliable)
  `${window.location.origin}/node_modules/pdfjs-dist/build/pdf.worker.min.js`,
  // Fallback to various CDNs with different protocols
  `https://unpkg.com/pdfjs-dist@4.4.168/build/pdf.worker.min.js`,
  `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.js`,
  `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.js`,
  // Protocol-relative fallbacks
  `//unpkg.com/pdfjs-dist@4.4.168/build/pdf.worker.min.js`,
  `//cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.js`
]

let workerInitialized = false
let currentWorkerIndex = 0

const initializeWorker = async () => {
  if (workerInitialized) return

  // Try each worker source until one works
  for (let i = currentWorkerIndex; i < workerSources.length; i++) {
    try {
      const workerSrc = workerSources[i]
      console.log(`🔧 Trying PDF.js worker source ${i + 1}/${workerSources.length}:`, workerSrc)

      // Test if worker source is accessible
      if (workerSrc.startsWith('http')) {
        try {
          const response = await fetch(workerSrc, { method: 'HEAD' })
          if (!response.ok) {
            console.warn(`⚠️ Worker source ${i + 1} not accessible:`, response.status)
            continue
          }
        } catch (fetchError) {
          console.warn(`⚠️ Worker source ${i + 1} fetch failed:`, fetchError.message)
          continue
        }
      }

      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc
      currentWorkerIndex = i
      workerInitialized = true
      console.log('✅ PDF.js worker initialized with source:', workerSrc)
      return
    } catch (error) {
      console.warn(`⚠️ PDF.js worker source ${i + 1} failed:`, error.message)
    }
  }

  // If all worker sources fail, try without worker (synchronous mode)
  console.warn('⚠️ All worker sources failed, falling back to synchronous mode')
  pdfjsLib.GlobalWorkerOptions.workerSrc = null
  workerInitialized = true
}

class PDFTextExtractor {
  constructor() {
    this.isInitialized = false
    this.extractionCache = new Map()
    this.initializePDFJS()
  }

  async initializePDFJS() {
    try {
      await initializeWorker()
      this.isInitialized = true
      console.log('✅ PDF.js initialized successfully')
    } catch (error) {
      console.error('❌ Failed to initialize PDF.js:', error)
      this.isInitialized = false
    }
  }

  // Extract full text content from PDF file
  async extractTextFromPDF(file) {
    if (!this.isInitialized) {
      // Try to initialize if not ready
      await this.initializePDFJS()
      if (!this.isInitialized) {
        throw new Error('PDF.js could not be initialized')
      }
    }

    // Check cache first
    const cacheKey = `${file.name}_${file.size}_${file.lastModified || Date.now()}`
    if (this.extractionCache.has(cacheKey)) {
      console.log('📦 Using cached PDF extraction for:', file.name)
      return this.extractionCache.get(cacheKey)
    }

    try {
      console.log('📄 Starting PDF text extraction for:', file.name)
      console.log('📊 File size:', Math.round(file.size / 1024), 'KB')

      // Convert file to ArrayBuffer for PDF.js
      const arrayBuffer = await file.arrayBuffer()
      console.log('✅ File converted to ArrayBuffer')

      // Load PDF document
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        verbosity: 0 // Reduce console output
      })

      const pdfDocument = await loadingTask.promise
      console.log('✅ PDF document loaded, pages:', pdfDocument.numPages)

      let fullText = ''
      const extractedPages = []

      // Extract text from each page
      for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
        try {
          const page = await pdfDocument.getPage(pageNum)
          const textContent = await page.getTextContent()
          
          // Combine text items from the page
          const pageText = textContent.items
            .map(item => item.str)
            .join(' ')
            .trim()

          if (pageText.length > 0) {
            extractedPages.push({
              pageNumber: pageNum,
              text: pageText,
              length: pageText.length
            })
            fullText += `\n\n=== Page ${pageNum} ===\n${pageText}`
          }

          console.log(`📄 Page ${pageNum}: ${pageText.length} characters extracted`)
        } catch (pageError) {
          console.warn(`⚠️ Error extracting page ${pageNum}:`, pageError.message)
          // Continue with other pages
        }
      }

      // Clean up and format the extracted text
      const cleanedText = this.cleanExtractedText(fullText)
      
      const result = {
        success: true,
        fileName: file.name,
        totalPages: pdfDocument.numPages,
        extractedPages: extractedPages.length,
        totalCharacters: cleanedText.length,
        extractedText: cleanedText,
        pageDetails: extractedPages,
        extractionTime: new Date().toISOString()
      }

      console.log('✅ PDF text extraction completed:')
      console.log(`   - Pages processed: ${extractedPages.length}/${pdfDocument.numPages}`)
      console.log(`   - Total characters: ${cleanedText.length}`)
      console.log(`   - Average chars per page: ${Math.round(cleanedText.length / extractedPages.length)}`)

      return result

    } catch (error) {
      console.error('❌ PDF text extraction failed:', error)
      
      return {
        success: false,
        fileName: file.name,
        error: error.message,
        extractedText: this.createFallbackContent(file, error),
        extractionTime: new Date().toISOString()
      }
    }
  }

  // Clean and format extracted text
  cleanExtractedText(rawText) {
    if (!rawText || rawText.trim().length === 0) {
      return ''
    }

    return rawText
      // Remove excessive whitespace
      .replace(/\s+/g, ' ')
      // Remove page separators that are too close together
      .replace(/=== Page \d+ ===\s*=== Page \d+ ===/g, '\n\n')
      // Normalize line breaks
      .replace(/\n\s*\n\s*\n/g, '\n\n')
      // Trim the result
      .trim()
  }

  // Create fallback content when extraction fails
  createFallbackContent(file, error) {
    const fileSize = Math.round(file.size / 1024)
    
    return `PDF Document: ${file.name}

File Information:
- Size: ${fileSize}KB
- Type: PDF Document
- Upload Time: ${new Date().toLocaleString()}

Extraction Status: Failed
Error: ${error.message}

This PDF file could not be processed for text extraction. This may be due to:
- Password protection or encryption
- Scanned images without OCR text layer
- Complex formatting or non-standard fonts
- Corrupted or unusual PDF structure

The document has been successfully uploaded and stored on IPFS. You can:
1. Try converting the PDF to a text format
2. Use OCR software if it contains scanned images
3. Copy and paste the content manually
4. Ask general questions about PDF document management

The file remains securely stored and accessible through the SecureX platform.`
  }

  // Check if PDF.js is ready
  isReady() {
    return this.isInitialized
  }

  // Get PDF metadata without full text extraction
  async getPDFMetadata(file) {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        verbosity: 0
      })

      const pdfDocument = await loadingTask.promise
      const metadata = await pdfDocument.getMetadata()

      return {
        success: true,
        pages: pdfDocument.numPages,
        title: metadata.info.Title || file.name,
        author: metadata.info.Author || 'Unknown',
        subject: metadata.info.Subject || '',
        creator: metadata.info.Creator || '',
        producer: metadata.info.Producer || '',
        creationDate: metadata.info.CreationDate || null,
        modificationDate: metadata.info.ModDate || null
      }
    } catch (error) {
      console.error('Error getting PDF metadata:', error)
      return {
        success: false,
        error: error.message
      }
    }
  }

  // Quick check if file contains extractable text
  async hasExtractableText(file, maxPagesToCheck = 3) {
    try {
      const arrayBuffer = await file.arrayBuffer()
      const loadingTask = pdfjsLib.getDocument({
        data: arrayBuffer,
        verbosity: 0
      })

      const pdfDocument = await loadingTask.promise
      const pagesToCheck = Math.min(maxPagesToCheck, pdfDocument.numPages)

      for (let pageNum = 1; pageNum <= pagesToCheck; pageNum++) {
        const page = await pdfDocument.getPage(pageNum)
        const textContent = await page.getTextContent()
        
        const pageText = textContent.items
          .map(item => item.str)
          .join(' ')
          .trim()

        if (pageText.length > 50) {
          return {
            hasText: true,
            sampleText: pageText.substring(0, 200),
            checkedPages: pageNum
          }
        }
      }

      return {
        hasText: false,
        checkedPages: pagesToCheck,
        message: 'No extractable text found in the first few pages'
      }
    } catch (error) {
      return {
        hasText: false,
        error: error.message
      }
    }
  }
}

// Create singleton instance
export const pdfTextExtractor = new PDFTextExtractor()
export default pdfTextExtractor
