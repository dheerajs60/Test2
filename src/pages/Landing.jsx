import React from 'react'
import { motion } from 'framer-motion'
import {
  DocumentTextIcon,
  ShieldCheckIcon,
  CloudArrowUpIcon,
  ChartBarIcon,
  SparklesIcon,
  ArrowRightIcon,
  RocketLaunchIcon,
  FolderIcon,
  ShieldExclamationIcon
} from '@heroicons/react/24/outline'
import NeonButton from '../components/ui/NeonButton'

const Landing = ({ onNavigateToDashboard }) => {

  const features = [
    {
      icon: SparklesIcon,
      iconBg: "from-purple-500 to-pink-500",
      title: "AI-Powered Document Summarization",
      description: "Instantly generates human-like summaries and key insights from any uploaded document in seconds, not using LLMs.",
      buttonText: "Try This Feature",
      illustration: "AI Processing..."
    },
    {
      icon: ShieldCheckIcon,
      iconBg: "from-blue-500 to-purple-500",
      title: "Blockchain-Based Document Verification",
      description: "Every uploaded document's fingerprint (hash) is securely logged on the blockchain to ensure it's tamper-proof and verifiable anytime.",
      buttonText: "Try This Feature",
      illustration: "Hash: 0x4A7B..."
    },
    {
      icon: CloudArrowUpIcon,
      iconBg: "from-teal-500 to-blue-500",
      title: "Upload & Store with Proof-of-Integrity",
      description: "Users can upload documents (currently stored locally for MVP) with a unique ID and hash protected for security verification.",
      buttonText: "Try This Feature",
      illustration: "Proof validated"
    },
    {
      icon: ChartBarIcon,
      iconBg: "from-indigo-500 to-purple-500",
      title: "Intelligent Dashboard",
      description: "Clean, modern UI to view, search, and manage uploaded documents along with verification status and summarized content.",
      buttonText: "Try This Feature",
      illustration: "Dashboard view"
    }
  ]

  const techStack = {
    Frontend: ["React.js", "Tailwind CSS", "Framer Motion", "Web3.js"],
    Backend: ["Node.js", "Express", "Smart Contracts", "API Gateway"],
    "AI/NLP": ["Gemini AI", "PDF.js", "Text Processing", "ML Models"],
    Blockchain: ["Ethereum", "Ethers.js", "Solidity", "MetaMask"],
    Storage: ["IPFS", "Pinata", "Local Storage", "Distributed Hash"]
  }

  const team = [
    { initials: "AV", role: "Front & Blockchain Developer", github: "avatar" },
    { initials: "DY", role: "Backend Developer", github: "dyang" },
    { initials: "DI", role: "Frontend Developer", github: "dinesh" },
    { initials: "BH", role: "AI/ML & Blockchain Developer", github: "bhargav" }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 text-white overflow-x-hidden">
      {/* Header Section */}
      <motion.header
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 pt-16 pb-24 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-6xl mx-auto text-center">
          {/* Logo */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="flex items-center justify-center mb-6"
          >
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center mr-3">
              <ShieldCheckIcon className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 via-blue-400 to-purple-500 bg-clip-text text-transparent">
              SecureX
            </h1>
            <SparklesIcon className="w-6 h-6 text-purple-400 ml-2" />
          </motion.div>

          {/* Tagline */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="text-2xl font-semibold mb-4 text-white"
          >
            Web3 + AI Powered Document Intelligence Platform
          </motion.h2>

          {/* Subtext */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-wrap justify-center items-center gap-4 text-sm text-purple-200 mb-8"
          >
            <span>Secure</span>
            <span className="text-purple-400">•</span>
            <span>Intelligent</span>
            <span className="text-purple-400">•</span>
            <span>Verifiable</span>
            <span className="text-purple-400">•</span>
            <span>Decentralized</span>
          </motion.div>

          {/* Dashboard Button */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            <button
              onClick={onNavigateToDashboard}
              className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white px-8 py-3 rounded-full font-semibold transition-all duration-300 shadow-lg hover:shadow-xl"
            >
              View Dashboard
            </button>
          </motion.div>
        </div>
      </motion.header>

      {/* Feature Cards Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{
                  y: -3,
                  boxShadow: "0 15px 35px rgba(99, 102, 241, 0.2)"
                }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                className="relative backdrop-blur-xl bg-slate-800/40 border border-slate-700/50 rounded-xl pt-8 px-6 pb-6 hover:bg-slate-800/60 hover:border-indigo-500/40 transition-all duration-300 group overflow-hidden"
              >
                {/* Floating Particles */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                  {[...Array(3)].map((_, particleIndex) => (
                    <motion.div
                      key={particleIndex}
                      className="absolute w-1 h-1 bg-purple-400 rounded-full opacity-30"
                      animate={{
                        x: [0, 100, 0],
                        y: [0, -50, 0],
                        opacity: [0, 1, 0]
                      }}
                      transition={{
                        duration: 4 + particleIndex,
                        repeat: Infinity,
                        delay: particleIndex * 1.5,
                        ease: "easeInOut"
                      }}
                      style={{
                        left: `${20 + particleIndex * 30}%`,
                        top: `${50 + particleIndex * 10}%`
                      }}
                    />
                  ))}
                </div>
                {/* Floating Icon with Specific Design */}
                <div className="absolute top-2 left-4">
                  <motion.div
                    className="w-10 h-10 rounded-lg flex items-center justify-center shadow-lg border border-white/20"
                    style={{
                      background: index === 0 ? '#6366f1' :
                                 index === 1 ? '#8b5cf6' :
                                 index === 2 ? '#06b6d4' : '#6366f1'
                    }}
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    transition={{ duration: 0.3 }}
                  >
                    {/* Custom animated icons for each feature */}
                    {index === 0 && (
                      <motion.div
                        animate={{
                          rotate: [0, 360],
                          scale: [1, 1.2, 1]
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className="text-white text-lg"
                      >
                        ✨
                      </motion.div>
                    )}
                    {index === 1 && (
                      <motion.div
                        animate={{
                          scale: [1, 1.1, 1],
                          opacity: [0.8, 1, 0.8]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className="text-white text-lg"
                      >
                        🛡️
                      </motion.div>
                    )}
                    {index === 2 && (
                      <motion.div
                        animate={{
                          y: [0, -2, 0],
                          rotate: [0, 5, -5, 0]
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className="text-white text-lg"
                      >
                        ⬆️
                      </motion.div>
                    )}
                    {index === 3 && (
                      <motion.div
                        animate={{
                          scale: [1, 0.9, 1.1, 1],
                          rotate: [0, -5, 5, 0]
                        }}
                        transition={{
                          duration: 2.5,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                        className="text-white text-lg"
                      >
                        📊
                      </motion.div>
                    )}
                  </motion.div>
                </div>

                {/* Illustration Area with Complex Graphics */}
                <div className="float-right w-28 h-18 mb-3 mr-2 relative">
                  <motion.div
                    className="w-full h-full rounded-lg flex items-center justify-center relative overflow-hidden"
                    style={{
                      background: index === 0 ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' :
                                 index === 1 ? 'linear-gradient(135deg, #7c3aed, #a855f7)' :
                                 index === 2 ? 'linear-gradient(135deg, #0891b2, #06b6d4)' : 'linear-gradient(135deg, #4f46e5, #6366f1)',
                      height: '72px'
                    }}
                    whileHover={{ scale: 1.02 }}
                  >
                    {/* Custom animated graphics for each illustration */}
                    {index === 0 && (
                      <div className="text-center relative">
                        {/* AI Processing Visual */}
                        <motion.div
                          animate={{ rotate: [0, 360] }}
                          transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                          className="text-white/80 text-2xl mb-1"
                        >
                          🧠
                        </motion.div>
                        <motion.div
                          animate={{ opacity: [0.4, 1, 0.4] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-xs text-white/90"
                        >
                          AI Processing...
                        </motion.div>
                        {/* Floating particles */}
                        {[...Array(4)].map((_, i) => (
                          <motion.div
                            key={i}
                            className="absolute w-1 h-1 bg-white/60 rounded-full"
                            animate={{
                              x: [0, 20, -20, 0],
                              y: [0, -15, 15, 0],
                              opacity: [0, 1, 0]
                            }}
                            transition={{
                              duration: 3 + i,
                              repeat: Infinity,
                              delay: i * 0.5
                            }}
                            style={{
                              left: `${30 + i * 15}%`,
                              top: `${40 + i * 10}%`
                            }}
                          />
                        ))}
                      </div>
                    )}
                    {index === 1 && (
                      <div className="text-center relative">
                        {/* Blockchain/Hash Visual */}
                        <motion.div
                          animate={{
                            scale: [1, 1.1, 1],
                            boxShadow: ["0 0 0 0 rgba(255,255,255,0.3)", "0 0 0 6px rgba(255,255,255,0)", "0 0 0 0 rgba(255,255,255,0)"]
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-white text-lg mb-1 inline-block p-1 rounded"
                        >
                          ⛓️
                        </motion.div>
                        <div className="text-xs text-white/90 mb-1">Hash: 0x4A7B...</div>
                        <motion.div
                          animate={{
                            color: ["#ffffff", "#10b981", "#ffffff"]
                          }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-xs font-bold"
                        >
                          ✓ Verified
                        </motion.div>
                      </div>
                    )}
                    {index === 2 && (
                      <div className="text-center relative">
                        {/* Upload/Storage Visual */}
                        <motion.div
                          animate={{ y: [0, -4, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="text-white text-xl mb-1"
                        >
                          📦
                        </motion.div>
                        <motion.div
                          animate={{
                            y: [5, -5, 5],
                            opacity: [0.6, 1, 0.6]
                          }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                          className="text-xs text-white/90 mb-1"
                        >
                          ⬆️ Uploading...
                        </motion.div>
                        <motion.div
                          animate={{
                            width: ["30%", "90%", "30%"]
                          }}
                          transition={{ duration: 3, repeat: Infinity }}
                          className="h-1 bg-white/60 rounded mx-auto"
                        />
                      </div>
                    )}
                    {index === 3 && (
                      <div className="text-center relative">
                        {/* Dashboard/Analytics Visual */}
                        <div className="flex items-end justify-center space-x-1 mb-2">
                          {[12, 8, 16, 10].map((height, i) => (
                            <motion.div
                              key={i}
                              animate={{
                                height: [`${height-4}px`, `${height+4}px`, `${height-4}px`]
                              }}
                              transition={{
                                duration: 1.5 + i * 0.2,
                                repeat: Infinity,
                                delay: i * 0.3
                              }}
                              className="w-2 bg-white/80 rounded-t"
                              style={{ height: `${height}px` }}
                            />
                          ))}
                        </div>
                        <div className="text-xs text-white/90">Dashboard</div>
                      </div>
                    )}
                  </motion.div>
                </div>

                {/* Content */}
                <div className="pt-4 clear-both">
                  <h4 className="text-base font-bold text-white mb-3 group-hover:text-purple-300 transition-colors flex items-center">
                    <span className="mr-2">📄</span>
                    <span>{feature.title}</span>
                  </h4>
                  <p className="text-gray-300 mb-4 text-sm leading-relaxed">
                    {feature.description}
                  </p>

                  {/* Try This Feature Button */}
                  <motion.button
                    className="inline-flex items-center px-4 py-2 rounded-lg text-white text-sm font-medium transition-all duration-300 relative overflow-hidden border"
                    style={{
                      background: index === 0 ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' :
                                 index === 1 ? 'linear-gradient(135deg, #8b5cf6, #a855f7)' :
                                 index === 2 ? 'linear-gradient(135deg, #0891b2, #06b6d4)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                      borderColor: index === 0 ? '#8b5cf6' :
                                  index === 1 ? '#a855f7' :
                                  index === 2 ? '#06b6d4' : '#8b5cf6'
                    }}
                    whileHover={{
                      scale: 1.02,
                      y: -1,
                      boxShadow: "0 4px 20px rgba(139, 92, 246, 0.4)"
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Animated background shine effect */}
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                      animate={{
                        x: ["-100%", "100%"]
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        repeatDelay: 4,
                        ease: "easeInOut"
                      }}
                    />
                    <span className="relative z-10">{feature.buttonText}</span>
                    <motion.div
                      animate={{ x: [0, 2, 0] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="relative z-10"
                    >
                      <ArrowRightIcon className="w-4 h-4 ml-2" />
                    </motion.div>
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* About SecureX Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <motion.h3
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl font-bold text-purple-300 mb-12"
          >
            About SecureX
          </motion.h3>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-8"
          >
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <DocumentTextIcon className="w-8 h-8 text-white" />
            </div>

            <h4 className="text-2xl font-bold text-white mb-4">
              Revolutionary Document Intelligence
            </h4>

            <p className="text-gray-300 text-lg leading-relaxed max-w-2xl mx-auto">
              SecureX is an AI-powered, blockchain-secured document vault that summarizes, encrypts, and
              stores your files with complete control and transparency. It's the smarter, decentralized
              alternative to Google Drive + ChatGPT.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.h3
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl font-bold text-center mb-4 text-purple-300"
          >
            Tech Stack
          </motion.h3>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-center text-gray-400 mb-12"
          >
            Built with cutting-edge technologies for optimal performance and security
          </motion.p>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {Object.entries(techStack).map(([category, technologies], index) => (
              <motion.div
                key={category}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300"
              >
                <div className="flex items-center mb-4">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center mr-3">
                    <span className="text-white text-sm font-bold">
                      {category === 'Frontend' ? '💻' :
                       category === 'Backend' ? '⚙️' :
                       category === 'AI/NLP' ? '🧠' :
                       category === 'Blockchain' ? '⛓️' : '💾'}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-white">{category}</h4>
                </div>
                <div className="space-y-2">
                  {technologies.map((tech, techIndex) => (
                    <div
                      key={techIndex}
                      className="px-3 py-2 bg-purple-500/10 border border-purple-500/20 rounded-full text-sm text-purple-200 hover:bg-purple-500/20 transition-colors text-center"
                    >
                      {tech}
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <motion.h3
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl font-bold text-center mb-4 text-purple-300"
          >
            Meet Our Team
          </motion.h3>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="text-center text-gray-400 mb-12"
          >
            Passionate developers building the future of document management
          </motion.p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {team.map((member, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.6 }}
                className="text-center backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300"
              >
                <div className="w-16 h-16 bg-gradient-to-br from-purple-500 via-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-xl font-bold text-white">{member.initials}</span>
                </div>
                <h4 className="text-sm font-semibold text-white mb-3">{member.role}</h4>
                <button className="inline-flex items-center px-3 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/30 rounded-lg text-xs text-purple-200 transition-colors">
                  <svg className="w-3 h-3 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                  </svg>
                  GitHub
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 sm:px-6 lg:px-8 border-t border-purple-500/20">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-wrap justify-center items-center gap-4 mb-8"
          >
            <div className="flex items-center px-4 py-2 bg-green-500/20 border border-green-500/30 rounded-full">
              <RocketLaunchIcon className="w-4 h-4 text-green-400 mr-2" />
              <span className="text-green-400 font-medium text-sm">🚀 MVP Ready</span>
            </div>
            <div className="flex items-center px-4 py-2 bg-blue-500/20 border border-blue-500/30 rounded-full">
              <FolderIcon className="w-4 h-4 text-blue-400 mr-2" />
              <span className="text-blue-400 font-medium text-sm">🗂 Local Storage</span>
            </div>
            <div className="flex items-center px-4 py-2 bg-purple-500/20 border border-purple-500/30 rounded-full">
              <ShieldExclamationIcon className="w-4 h-4 text-purple-400 mr-2" />
              <span className="text-purple-400 font-medium text-sm">🛡 Blockchain Ready</span>
            </div>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="text-center text-gray-400"
          >
            Experience the future of secure document management with Web3 technology
          </motion.p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
