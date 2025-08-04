// PDF Processing Diagnostics Tool

import aiDocumentService from '../services/aiDocumentService'
import pdfContentInjector from '../services/pdfContentInjector'
import { ipfsService } from '../services/ipfsService'

class PDFDiagnostics {
  
  // Run comprehensive PDF processing diagnostics
  async diagnosePDFDocument(document) {
    console.log('🔍 Running PDF diagnostics for:', document.fileName)
    
    const diagnostics = {
      document: document.fileName,
      ipfsHash: document.ipfsHash,
      fileSize: document.fileSize,
      timestamp: new Date().toISOString(),
      checks: {}
    }

    // Check 1: Local storage check
    diagnostics.checks.localStorage = await this.checkLocalStorage(document)
    
    // Check 2: IPFS accessibility
    diagnostics.checks.ipfsAccess = await this.checkIPFSAccess(document)
    
    // Check 3: Demo content availability
    diagnostics.checks.demoContent = this.checkDemoContent(document)
    
    // Check 4: PDF.js readiness
    diagnostics.checks.pdfJsReady = this.checkPDFJSStatus()
    
    // Summary and recommendations
    diagnostics.summary = this.generateSummary(diagnostics.checks)
    diagnostics.recommendations = this.generateRecommendations(diagnostics.checks)
    
    console.log('📊 PDF Diagnostics Results:', diagnostics)
    return diagnostics
  }

  // Check local storage for PDF content
  async checkLocalStorage(document) {
    const results = {
      hasStoredContent: false,
      storageKeys: [],
      contentSources: []
    }

    const storageKeys = [
      `pdf_content_${document.ipfsHash}`,
      `file_content_${document.ipfsHash}`,
      `ipfs_${document.ipfsHash}`
    ]

    for (const key of storageKeys) {
      try {
        const stored = localStorage.getItem(key)
        if (stored) {
          results.storageKeys.push(key)
          
          const parsed = JSON.parse(stored)
          if (parsed.extractedText && parsed.extractedText.length > 100) {
            results.hasStoredContent = true
            results.contentSources.push({ key, type: 'extractedText', length: parsed.extractedText.length })
          }
          if (parsed.content && parsed.content.length > 100) {
            results.hasStoredContent = true
            results.contentSources.push({ key, type: 'content', length: parsed.content.length })
          }
        }
      } catch (e) {
        // Skip invalid entries
      }
    }

    return results
  }

  // Check IPFS accessibility
  async checkIPFSAccess(document) {
    const results = {
      accessible: false,
      testedUrls: [],
      successfulUrls: [],
      errors: []
    }

    const ipfsUrls = ipfsService.getIPFSUrls(document.ipfsHash)
    
    for (const url of ipfsUrls.slice(0, 3)) { // Test first 3 URLs
      try {
        results.testedUrls.push(url)
        
        const response = await fetch(url, {
          method: 'HEAD',
          timeout: 5000
        })
        
        if (response.ok) {
          results.accessible = true
          results.successfulUrls.push({
            url,
            status: response.status,
            contentType: response.headers.get('content-type'),
            contentLength: response.headers.get('content-length')
          })
        }
      } catch (error) {
        results.errors.push({ url, error: error.message })
      }
    }

    return results
  }

  // Check demo content availability
  checkDemoContent(document) {
    return {
      hasSpecificContent: pdfContentInjector.hasContentForPDF(document.fileName),
      availableDemoPDFs: pdfContentInjector.getAvailablePDFs(),
      canGenerateGeneric: true
    }
  }

  // Check PDF.js status
  checkPDFJSStatus() {
    try {
      // Check if PDF.js is loaded
      const hasPDFJS = typeof window !== 'undefined' && window.pdfjsLib !== undefined
      return {
        loaded: hasPDFJS,
        workerConfigured: true, // Assume configured
        ready: hasPDFJS
      }
    } catch (error) {
      return {
        loaded: false,
        error: error.message,
        ready: false
      }
    }
  }

  // Generate summary
  generateSummary(checks) {
    const summary = []
    
    if (checks.localStorage.hasStoredContent) {
      summary.push('✅ Local content available')
    } else {
      summary.push('❌ No local content found')
    }
    
    if (checks.ipfsAccess.accessible) {
      summary.push('✅ IPFS accessible')
    } else {
      summary.push('❌ IPFS not accessible')
    }
    
    if (checks.demoContent.hasSpecificContent) {
      summary.push('✅ Demo content available')
    } else {
      summary.push('⚠️ Generic content only')
    }
    
    if (checks.pdfJsReady.ready) {
      summary.push('✅ PDF.js ready')
    } else {
      summary.push('❌ PDF.js not ready')
    }
    
    return summary
  }

  // Generate recommendations
  generateRecommendations(checks) {
    const recommendations = []
    
    if (!checks.localStorage.hasStoredContent && !checks.ipfsAccess.accessible) {
      recommendations.push('🔄 Try re-uploading the document to ensure proper storage')
    }
    
    if (!checks.ipfsAccess.accessible) {
      recommendations.push('🌐 Check internet connection and IPFS gateway availability')
    }
    
    if (!checks.pdfJsReady.ready) {
      recommendations.push('📚 PDF.js library may need initialization')
    }
    
    if (!checks.demoContent.hasSpecificContent) {
      recommendations.push('💡 Document will use intelligent content inference')
    }
    
    if (recommendations.length === 0) {
      recommendations.push('✅ System is ready for PDF processing')
    }
    
    return recommendations
  }

  // Quick fix attempt
  async attemptQuickFix(document) {
    console.log('🔧 Attempting quick fix for:', document.fileName)
    
    try {
      // Try to get content using the AI document service
      const content = await aiDocumentService.extractDocumentContent(document)
      
      if (content && content.length > 100) {
        console.log('✅ Quick fix successful - content extracted')
        return { success: true, content, method: 'aiDocumentService' }
      }
      
      // Try demo content injection
      if (pdfContentInjector.hasContentForPDF(document.fileName)) {
        const demoContent = pdfContentInjector.getContentForPDF(document.fileName)
        console.log('✅ Quick fix successful - demo content used')
        return { success: true, content: demoContent, method: 'demoContent' }
      }
      
      return { success: false, error: 'No viable content source found' }
      
    } catch (error) {
      console.error('❌ Quick fix failed:', error)
      return { success: false, error: error.message }
    }
  }
}

// Create singleton instance
export const pdfDiagnostics = new PDFDiagnostics()
export default pdfDiagnostics

// Add to window for console debugging
if (typeof window !== 'undefined') {
  window.pdfDiagnostics = pdfDiagnostics
  window.diagnosePDF = (fileName) => {
    const documents = JSON.parse(localStorage.getItem('securex_documents') || '[]')
    const doc = documents.find(d => d.fileName === fileName)
    if (doc) {
      return pdfDiagnostics.diagnosePDFDocument(doc)
    } else {
      console.error('Document not found:', fileName)
    }
  }
}
