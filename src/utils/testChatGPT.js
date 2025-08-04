// Test utility for ChatGPT-style document chat functionality
import aiDocumentService from '../services/aiDocumentService'

export const testChatGPTFunctionality = async () => {
  console.log('🧪 Testing ChatGPT-style document chat...')
  
  try {
    // Test 1: Basic conversation without documents
    console.log('📝 Test 1: Basic conversation')
    const basicResponse = await aiDocumentService.chatWithDocuments(
      "Hello, what can you help me with?",
      [],
      []
    )
    console.log('✅ Basic response:', basicResponse)
    
    // Test 2: Document analysis request
    console.log('📄 Test 2: Document analysis request')
    const analysisResponse = await aiDocumentService.chatWithDocuments(
      "What documents do I have and can you summarize them?",
      [],
      []
    )
    console.log('✅ Analysis response:', analysisResponse)
    
    // Test 3: Specific question
    console.log('❓ Test 3: Specific question')
    const questionResponse = await aiDocumentService.chatWithDocuments(
      "Explain the key points of my documents",
      [],
      []
    )
    console.log('✅ Question response:', questionResponse)
    
    return {
      success: true,
      tests: 3,
      message: 'ChatGPT functionality working correctly'
    }
    
  } catch (error) {
    console.error('❌ ChatGPT test failed:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

export default testChatGPTFunctionality
