import { IPFS_CONFIG } from '../config/contract'

class IPFSService {
  constructor() {
    this.defaultGateway = IPFS_CONFIG.gateways[0]
  }

  // Upload file to IPFS (mock implementation for demo)
  async uploadFile(file, onProgress = null) {
    try {
      console.log('Uploading file to IPFS:', file.name)
      
      // Simulate upload progress
      if (onProgress) {
        for (let progress = 0; progress <= 100; progress += 10) {
          onProgress(progress)
          await new Promise(resolve => setTimeout(resolve, 200))
        }
      }
      
      // Generate mock IPFS hash based on file content
      const fileBuffer = await file.arrayBuffer()
      const hashInput = new Uint8Array(fileBuffer)
      
      // Simple hash generation for demo (in production use real IPFS upload)
      let hash = 'Qm'
      const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
      for (let i = 0; i < 44; i++) {
        hash += chars.charAt(Math.floor(Math.random() * chars.length))
      }
      
      // Add some deterministic elements based on file
      const fileHash = await this.generateFileHash(file)
      hash = `Qm${fileHash}${Math.random().toString(36).substr(2, 20)}`
      
      console.log('File uploaded to IPFS:', hash)
      
      return {
        success: true,
        hash,
        size: file.size,
        name: file.name,
        type: file.type
      }
    } catch (error) {
      console.error('IPFS upload failed:', error)
      throw new Error(`IPFS upload failed: ${error.message}`)
    }
  }

  // Upload file to IPFS using Pinata (real implementation)
  async uploadToPinata(file, apiKey, apiSecret) {
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      const pinataMetadata = JSON.stringify({
        name: file.name,
        keyvalues: {
          uploadedBy: 'SecureX',
          timestamp: Date.now().toString()
        }
      })
      formData.append('pinataMetadata', pinataMetadata)
      
      const response = await fetch(IPFS_CONFIG.uploadEndpoints.pinata.url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'pinata_api_key': apiKey,
          'pinata_secret_api_key': apiSecret
        },
        body: formData
      })
      
      if (!response.ok) {
        throw new Error(`Pinata upload failed: ${response.statusText}`)
      }
      
      const result = await response.json()
      
      return {
        success: true,
        hash: result.IpfsHash,
        size: result.PinSize,
        timestamp: result.Timestamp
      }
    } catch (error) {
      console.error('Pinata upload failed:', error)
      throw new Error(`Pinata upload failed: ${error.message}`)
    }
  }

  // Generate deterministic hash for file content
  async generateFileHash(file) {
    try {
      const buffer = await file.arrayBuffer()
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
      return hashHex.slice(0, 20) // Use first 20 characters
    } catch (error) {
      console.error('Error generating file hash:', error)
      return Math.random().toString(36).substr(2, 20)
    }
  }

  // Get IPFS URL for a hash with file-specific access
  getIPFSUrl(hash, gatewayIndex = 0, fileName = null) {
    const gateway = IPFS_CONFIG.gateways[gatewayIndex] || this.defaultGateway

    // If we have a filename, try both direct access and directory access
    if (fileName) {
      // Try direct file access first (most common case)
      return `${gateway}/${hash}`
    }

    return `${gateway}/${hash}`
  }

  // Get multiple gateway URLs with file-specific access patterns
  getIPFSUrls(hash, fileName = null) {
    const urls = []

    IPFS_CONFIG.gateways.forEach(gateway => {
      // Primary: Direct hash access (most common)
      urls.push(`${gateway}/${hash}`)

      // Secondary: If filename provided, try file-specific patterns
      if (fileName) {
        // Try common directory patterns that IPFS uploads might create
        urls.push(`${gateway}/${hash}/${fileName}`)
        urls.push(`${gateway}/${hash}/file`)
        urls.push(`${gateway}/${hash}/content`)

        // Try with URL encoding for special characters
        const encodedFileName = encodeURIComponent(fileName)
        if (encodedFileName !== fileName) {
          urls.push(`${gateway}/${hash}/${encodedFileName}`)
        }
      }
    })

    return urls
  }

  // Get file-specific URLs for document content access
  getDocumentContentUrls(hash, fileName) {
    const urls = []

    IPFS_CONFIG.gateways.forEach(gateway => {
      // Strategy 1: Direct hash access (file is the hash content)
      urls.push(`${gateway}/${hash}`)

      // Strategy 2: Hash points to directory containing the file
      if (fileName) {
        urls.push(`${gateway}/${hash}/${fileName}`)

        // Strategy 3: Common directory structures
        urls.push(`${gateway}/${hash}/file`)
        urls.push(`${gateway}/${hash}/content`)
        urls.push(`${gateway}/${hash}/data`)

        // Strategy 4: Try with different file extensions if needed
        const baseName = fileName.split('.')[0]
        const extension = fileName.split('.').pop()
        if (baseName && extension) {
          urls.push(`${gateway}/${hash}/${baseName}`)
          urls.push(`${gateway}/${hash}/document.${extension}`)
        }
      }

      // Strategy 5: Try raw access (bypasses HTML rendering)
      urls.push(`${gateway}/${hash}?raw=true`)
      if (fileName) {
        urls.push(`${gateway}/${hash}/${fileName}?raw=true`)
      }
    })

    return urls
  }

  // Download file from IPFS
  async downloadFile(hash, fileName = 'download') {
    try {
      const url = this.getIPFSUrl(hash)
      console.log('Downloading from IPFS:', url)
      
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(`Download failed: ${response.statusText}`)
      }
      
      const blob = await response.blob()
      
      // Create download link
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
      
      return {
        success: true,
        size: blob.size,
        type: blob.type
      }
    } catch (error) {
      console.error('IPFS download failed:', error)
      throw new Error(`Download failed: ${error.message}`)
    }
  }

  // Check if IPFS hash is accessible
  async checkIPFSAccess(hash) {
    try {
      const url = this.getIPFSUrl(hash)
      const response = await fetch(url, { method: 'HEAD' })
      return response.ok
    } catch (error) {
      console.error('IPFS access check failed:', error)
      return false
    }
  }

  // Get file metadata from IPFS
  async getFileMetadata(hash) {
    try {
      const url = this.getIPFSUrl(hash)
      const response = await fetch(url, { method: 'HEAD' })
      
      if (!response.ok) {
        throw new Error(`Failed to get metadata: ${response.statusText}`)
      }
      
      return {
        size: parseInt(response.headers.get('content-length') || '0'),
        type: response.headers.get('content-type') || 'application/octet-stream',
        lastModified: response.headers.get('last-modified'),
        accessible: true
      }
    } catch (error) {
      console.error('Error getting file metadata:', error)
      return {
        size: 0,
        type: 'unknown',
        lastModified: null,
        accessible: false
      }
    }
  }
}

// Create singleton instance
export const ipfsService = new IPFSService()
export default ipfsService
