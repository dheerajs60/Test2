import React, { useState } from 'react'
import { WalletProvider } from './contexts/WalletContext'
import { DocumentProvider } from './contexts/DocumentContext'
import { IPFSProviderProvider } from './contexts/IPFSProviderContext'
import { ToastProvider } from './components/ui/Toast'
import DashboardLayout from './components/layout/DashboardLayout'
import ErrorBoundary from './components/ErrorBoundary'
import Landing from './pages/Landing'
import Overview from './pages/Overview'
import Upload from './pages/Upload'
import RecentDocuments from './pages/RecentDocuments'
import IPFSSettings from './pages/IPFSSettings'
import ActivityLogs from './pages/ActivityLogs'
import DownloadCenter from './pages/DownloadCenter'
import AIDocumentChatAdvanced from './pages/AIDocumentChatAdvanced'
import AccessControl from './pages/AccessControl'

const App = () => {
  const [currentPage, setCurrentPage] = useState('landing')

  const renderPage = () => {
    switch (currentPage) {
      case 'landing':
        return <Landing />
      case 'overview':
        return <Overview />
      case 'upload':
        return <Upload />
      case 'recent':
        return <RecentDocuments />
      case 'ipfs-settings':
        return <IPFSSettings />
      case 'activity':
        return <ActivityLogs />
      case 'download':
        return <DownloadCenter />
      case 'chat':
        return <AIDocumentChatAdvanced />
      case 'control':
        return <AccessControl />
      default:
        return <Landing />
    }
  }

  // Navigation function to be passed to Landing page
  const navigateToDashboard = () => {
    setCurrentPage('overview')
  }

  // Check if we're on landing page to avoid wrapping it in dashboard layout
  const isLandingPage = currentPage === 'landing'

  return (
    <ErrorBoundary>
      <ToastProvider>
        <IPFSProviderProvider>
          <DocumentProvider>
            <WalletProvider>
              {isLandingPage ? (
                <Landing onNavigateToDashboard={navigateToDashboard} />
              ) : (
                <DashboardLayout currentPage={currentPage} onPageChange={setCurrentPage}>
                  {renderPage()}
                </DashboardLayout>
              )}
            </WalletProvider>
          </DocumentProvider>
        </IPFSProviderProvider>
      </ToastProvider>
    </ErrorBoundary>
  )
}

export default App
