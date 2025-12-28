import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getAvailableModels, checkConnection } from '../services/apiService'
import GlassCard from './GlassCard'
import AnimatedButton from './AnimatedButton'

export default function OllamaConfig({ onModelChange, currentModel }) {
  const [isOpen, setIsOpen] = useState(false)
  const [models, setModels] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState({ ollamaConnected: false })

  useEffect(() => {
    if (isOpen) {
      loadModels()
      checkConnectionStatus()
    }
  }, [isOpen])

  const loadModels = async () => {
    setIsLoading(true)
    const availableModels = await getAvailableModels()
    setModels(availableModels)
    setIsLoading(false)
  }

  const checkConnectionStatus = async () => {
    const status = await checkConnection()
    setConnectionStatus(status)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 right-4 z-50 px-4 py-2 glass rounded-lg text-sm text-gray-400 hover:text-white transition-colors"
        aria-label="Ollama Settings"
      >
        ⚙️ Settings
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            />

            {/* Config Panel */}
            <motion.div
              initial={{ opacity: 0, x: 400 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 400 }}
              className="fixed top-0 right-0 h-full w-96 z-50 p-6 overflow-y-auto"
            >
              <GlassCard className="h-full">
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-white">Settings</h2>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="text-gray-400 hover:text-white text-2xl"
                    >
                      ×
                    </button>
                  </div>

                  {/* Connection Status */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${connectionStatus.backendRunning ? 'bg-green-400' : 'bg-red-400'}`} />
                      <span className="text-sm text-gray-300">
                        Backend: {connectionStatus.backendRunning ? 'Running' : 'Stopped'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${connectionStatus.ollamaConnected ? 'bg-green-400' : 'bg-red-400'}`} />
                      <span className="text-sm text-gray-300">
                        Ollama: {connectionStatus.ollamaConnected ? 'Connected' : 'Disconnected'}
                      </span>
                    </div>
                    {connectionStatus.error && (
                      <p className="text-xs text-red-400 mt-2">
                        {connectionStatus.error}
                      </p>
                    )}
                    {connectionStatus.suggestion && (
                      <p className="text-xs text-yellow-400 mt-1">
                        {connectionStatus.suggestion}
                      </p>
                    )}
                    {connectionStatus.ollamaUrl && (
                      <p className="text-xs text-gray-500">
                        Ollama URL: {connectionStatus.ollamaUrl}
                      </p>
                    )}
                  </div>

                  {/* Model Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Select Model
                    </label>
                    {isLoading ? (
                      <div className="text-gray-400 text-sm">Loading models...</div>
                    ) : models.length > 0 ? (
                      <select
                        value={currentModel}
                        onChange={(e) => onModelChange(e.target.value)}
                        className="w-full p-3 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none"
                      >
                        {models.map((model) => (
                          <option key={model} value={model} className="bg-dark-bg">
                            {model}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="text-gray-400 text-sm">
                        No models found. Make sure backend and Ollama are running.
                      </div>
                    )}
                  </div>

                  {/* Refresh Button */}
                  <AnimatedButton
                    onClick={() => {
                      loadModels()
                      checkConnectionStatus()
                    }}
                    variant="secondary"
                    className="w-full"
                  >
                    Refresh Connection
                  </AnimatedButton>

                  <div className="text-xs text-gray-500 space-y-2">
                    <p>Backend API: http://localhost:8000</p>
                    <p>Ollama: http://localhost:11434</p>
                    <p>Make sure both services are running.</p>
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
