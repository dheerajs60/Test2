// Test utility to verify PDF.js is working correctly
import pdfTextExtractor from '../services/pdfTextExtractor'

export const testPDFProcessor = async () => {
  console.log('🧪 Testing PDF processor...')

  try {
    // Check health first
    const health = await pdfTextExtractor.checkWorkerHealth()
    console.log('📊 PDF.js Health Check:', health)

    if (!health.healthy) {
      console.error('❌ PDF.js health check failed:', health.error)
      return { success: false, error: 'Health check failed' }
    }

    console.log('✅ PDF.js is configured correctly')
    console.log('🔧 Processing mode:', health.processingMode)
    console.log('⏱️ Timeout handling: 12s with graceful fallback')

    return {
      success: true,
      health,
      message: 'PDF processor ready with optimized timeout handling'
    }
  } catch (error) {
    console.error('❌ PDF processor test failed:', error)
    return { success: false, error: error.message }
  }
}

// Test with a simple validation
export const validatePDFProcessor = () => {
  console.log('🔍 Validating PDF processor configuration...')
  
  const isReady = pdfTextExtractor.isReady()
  console.log('📋 PDF Extractor Ready:', isReady)
  
  return {
    ready: isReady,
    timestamp: new Date().toISOString()
  }
}

export default testPDFProcessor
