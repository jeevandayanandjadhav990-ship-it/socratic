import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ThreeScene from './components/ThreeScene'
import ProgressBar from './components/ProgressBar'
import LandingScreen from './screens/LandingScreen'
import TopicSelectionScreen from './screens/TopicSelectionScreen'
import QuestionScreen from './screens/QuestionScreen'
import OllamaConfig from './components/OllamaConfig'
import { generateQuestion, checkConnection, getAvailableModels } from './services/apiService'

function App() {
  const [screen, setScreen] = useState('landing') // landing, topic, question
  const [topic, setTopic] = useState(null)
  const [currentQuestion, setCurrentQuestion] = useState(null)
  const [previousQuestion, setPreviousQuestion] = useState('')
  const [difficultyLevel, setDifficultyLevel] = useState(0) // Start at 0 (beginner)
  const [questionType, setQuestionType] = useState('mcq')
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 })
  const [reducedMotion, setReducedMotion] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState({ ollamaConnected: false })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [ollamaModel, setOllamaModel] = useState(null) // Will be set from available models

  // Track mouse for parallax
  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1
      })
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  // Check for reduced motion preference
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)
    
    const handleChange = (e) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Check backend and Ollama connection on mount and periodically
  useEffect(() => {
    const checkConnectionStatus = async () => {
      const status = await checkConnection()
      setConnectionStatus(status)
      
      // Auto-detect and set the first available model if not set
      if (status.ollamaConnected && !ollamaModel) {
        const models = await getAvailableModels()
        if (models.length > 0) {
          setOllamaModel(models[0])
          console.log('Auto-selected model:', models[0])
        }
      }
      
      if (!status.backendRunning) {
        setError('Backend server is not running. Please start it with: npm run dev:backend')
      } else if (!status.ollamaConnected) {
        setError(status.suggestion || 'Ollama is not running. Please start Ollama on http://localhost:11434')
      } else {
        setError(null) // Clear error if everything is connected
      }
    }
    
    checkConnectionStatus()
    // Check every 10 seconds
    const interval = setInterval(checkConnectionStatus, 10000)
    
    return () => clearInterval(interval)
  }, [ollamaModel])

  const handleStart = () => {
    setScreen('topic')
  }

  const handleTopicSelect = async (selectedTopic) => {
    setTopic(selectedTopic)
    setScreen('question')
    setPreviousQuestion('') // Reset previous question for new topic
    setDifficultyLevel(0) // Start at beginner level
    setQuestionType('mcq') // Reset to default question type
    await loadQuestion(selectedTopic, 0, 'mcq')
  }

  const handleBack = () => {
    if (screen === 'question') {
      setScreen('topic')
      setCurrentQuestion(null)
    } else if (screen === 'topic') {
      setScreen('landing')
    }
  }

  const loadQuestion = async (topicName, level, type) => {
    setIsLoading(true)
    setError(null)
    try {
      // Use null if model not set - backend will auto-detect
      const question = await generateQuestion(
        topicName,
        level,
        type,
        previousQuestion, // Pass the previous question to ensure no repetition
        ollamaModel || null
      )
      setCurrentQuestion(question)
      // Store current question as previous for next iteration
      // Include question text + options to help prevent similar questions
      const prevQuestionData = question.question +
        (question.options?.length > 0 ? ' (' + question.options.join(', ') + ')' : '')
      setPreviousQuestion(prevQuestionData)
    } catch (error) {
      console.error('Error loading question:', error)
      setError(`Failed to generate question: ${error.message}`)
    } finally {
      setIsLoading(false)
    }
  }

  const handleNextQuestion = async () => {
    // Progressively increase difficulty or change question type
    const types = ['mcq', 'fill_in_the_blank', 'multiple_answer', 'critical_thinking', 'puzzle', 'confidence_based', 'evidence_based', 'clarification']
    const currentTypeIndex = types.indexOf(questionType)
    const nextTypeIndex = (currentTypeIndex + 1) % types.length
    
    let nextLevel = difficultyLevel
    // Increase depth when cycling through all question types
    if (nextTypeIndex === 0 && currentTypeIndex === types.length - 1) {
      nextLevel = difficultyLevel + 1 // No upper limit - can go to 9+
    }
    
    setQuestionType(types[nextTypeIndex])
    setDifficultyLevel(nextLevel)
    await loadQuestion(topic, nextLevel, types[nextTypeIndex])
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Three.js Background Scene */}
      {!reducedMotion && <ThreeScene mousePosition={mousePosition} />}
      
      {/* Progress Bar */}
      {screen === 'question' && (
        <ProgressBar currentLevel={difficultyLevel + 1} />
      )}

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {screen === 'landing' && (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5 }}
          >
            <LandingScreen onStart={handleStart} />
          </motion.div>
        )}

        {screen === 'topic' && (
          <motion.div
            key="topic"
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.5 }}
          >
            <TopicSelectionScreen
              onTopicSelect={handleTopicSelect}
              onBack={handleBack}
            />
          </motion.div>
        )}

        {screen === 'question' && (
          <motion.div
            key="question"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.5 }}
          >
            <QuestionScreen
              question={currentQuestion}
              onAnswerSubmit={handleNextQuestion}
              onNext={handleNextQuestion}
              onBack={handleBack}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-4 glass border border-red-500 rounded-lg max-w-md"
        >
          <div className="flex items-center gap-3">
            <span className="text-red-400">⚠️</span>
            <div>
              <p className="text-white font-semibold">Connection Error</p>
              <p className="text-gray-300 text-sm">{error}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Ollama Configuration */}
      <OllamaConfig 
        onModelChange={setOllamaModel} 
        currentModel={ollamaModel}
      />

      {/* Connection Status */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-1 px-4 py-2 glass rounded-lg">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connectionStatus.backendRunning ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className="text-xs text-gray-400">
            Backend: {connectionStatus.backendRunning ? 'Running' : 'Stopped'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${connectionStatus.ollamaConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          <span className="text-xs text-gray-400">
            Ollama: {connectionStatus.ollamaConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Accessibility: Reduced Motion Toggle */}
      <button
        onClick={() => setReducedMotion(!reducedMotion)}
        className="fixed bottom-4 left-4 z-50 px-4 py-2 glass rounded-lg text-sm text-gray-400 hover:text-white transition-colors"
        aria-label="Toggle reduced motion"
      >
        {reducedMotion ? 'Enable Animations' : 'Reduce Motion'}
      </button>
    </div>
  )
}

export default App
