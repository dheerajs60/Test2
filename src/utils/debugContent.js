// Debug utility to check what content is actually stored for documents

export const debugStoredContent = () => {
  console.log('🔍 DEBUG: Checking all stored document content...')
  
  const results = {
    localStorage: [],
    fileContent: [],
    pdfContent: [],
    documents: []
  }
  
  // Check localStorage for all keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key) {
      try {
        const value = localStorage.getItem(key)
        const parsed = JSON.parse(value)
        
        if (key.startsWith('file_content_')) {
          results.fileContent.push({
            key,
            hasContent: !!parsed.content,
            contentLength: parsed.content?.length || 0,
            fileName: parsed.fileName,
            contentPreview: parsed.content?.substring(0, 200) + '...'
          })
        } else if (key.startsWith('pdf_content_')) {
          results.pdfContent.push({
            key,
            success: !!parsed.success,
            hasExtractedText: !!parsed.extractedText,
            contentLength: parsed.extractedText?.length || 0,
            fileName: parsed.fileName,
            totalPages: parsed.metadata?.totalPages,
            extractedPages: parsed.metadata?.extractedPages,
            contentPreview: parsed.extractedText?.substring(0, 200) + '...'
          })
        } else if (key.startsWith('ipfs_')) {
          results.localStorage.push({
            key,
            data: parsed
          })
        } else if (key === 'securex_documents') {
          results.documents = parsed
        }
      } catch (e) {
        console.warn('Could not parse localStorage item:', key)
      }
    }
  }
  
  console.log('📦 File Content Storage:', results.fileContent)
  console.log('📄 PDF Extracted Content:', results.pdfContent)
  console.log('🗄️ IPFS Storage:', results.localStorage)
  console.log('📄 Documents:', results.documents)
  
  return results
}

export const checkSpecificDocument = (fileName) => {
  console.log(`🔍 Checking content for: ${fileName}`)
  
  const documents = JSON.parse(localStorage.getItem('securex_documents') || '[]')
  const matchingDoc = documents.find(doc => doc.fileName === fileName)
  
  if (!matchingDoc) {
    console.log('❌ Document not found in securex_documents')
    return null
  }
  
  console.log('📄 Found document:', matchingDoc)
  
  // Check if we have stored content for this document
  const contentKey = `file_content_${matchingDoc.ipfsHash}`
  const storedContent = localStorage.getItem(contentKey)
  
  if (storedContent) {
    try {
      const parsed = JSON.parse(storedContent)
      console.log('✅ Found stored content:')
      console.log('- Content length:', parsed.content?.length || 0)
      console.log('- Content preview:', parsed.content?.substring(0, 300) + '...')
      return parsed
    } catch (e) {
      console.log('❌ Error parsing stored content:', e)
    }
  } else {
    console.log('❌ No stored content found for key:', contentKey)
  }
  
  return null
}

// Add to window for easy debugging in console
if (typeof window !== 'undefined') {
  window.debugStoredContent = debugStoredContent
  window.checkSpecificDocument = checkSpecificDocument
}
