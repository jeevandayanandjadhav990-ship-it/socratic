/**
 * API Service for Socratic Question Generation
 * Connects to backend server running on http://localhost:8000
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

/**
 * Generates a Socratic question using the backend API
 * @param {string} topic - The topic to generate questions about
 * @param {number} currentDepth - Current depth level (0-9+)
 * @param {string} questionType - Type of question to generate
 * @param {string} previousQuestion - Previous question (optional)
 * @param {string} model - Ollama model to use (optional)
 * @returns {Promise<Object>} Question object in the specified JSON format
 */
export const generateQuestion = async (
  topic,
  currentDepth = 0,
  questionType = 'mcq',
  previousQuestion = '',
  model = null
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/question`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic,
        currentDepth,
        questionType,
        previousQuestion,
        model
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `API error: ${response.status} ${response.statusText}`)
    }

    const questionData = await response.json()
    
    // Check if there's an error in the response
    if (questionData.error) {
      console.warn('Backend returned error:', questionData.error)
    }

    return questionData

  } catch (error) {
    console.error('Error generating question:', error)
    throw error
  }
}

/**
 * Check if backend and Ollama are connected
 */
export const checkConnection = async () => {
  try {
    // Create timeout controller
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)
    
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      return { 
        ollamaConnected: false, 
        backendRunning: false,
        error: `Backend returned status ${response.status}` 
      }
    }
    return await response.json()
  } catch (error) {
    // Check if it's a network error (backend not running)
    if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch'))) {
      return { 
        ollamaConnected: false, 
        backendRunning: false,
        error: 'Cannot reach backend server. Make sure it\'s running on http://localhost:8000',
        suggestion: 'Run: npm run dev:backend (or npm run dev from root)'
      }
    }
    // Check if it's a timeout
    if (error.name === 'AbortError' || error.message.includes('aborted')) {
      return {
        ollamaConnected: false,
        backendRunning: false,
        error: 'Connection to backend timed out',
        suggestion: 'Backend may be slow to respond or not running'
      }
    }
    return { 
      ollamaConnected: false, 
      backendRunning: true,
      error: error.message 
    }
  }
}

/**
 * Get available Ollama models
 */
export const getAvailableModels = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/models`)
    if (!response.ok) return []
    const data = await response.json()
    return data.models || []
  } catch (error) {
    console.error('Error fetching models:', error)
    return []
  }
}

/**
 * Evaluate user's answer using semantic understanding
 * @param {string} topic - The topic
 * @param {string} questionType - Type of question
 * @param {string} question - The question text
 * @param {string} expectedAnswer - Expected answer
 * @param {string} userAnswer - User's answer
 * @param {number} confidence - User's confidence (1-5, optional)
 * @param {string} model - Ollama model to use (optional)
 * @returns {Promise<Object>} Evaluation result with score, feedback, etc
 */
export const evaluateAnswer = async (
  topic,
  questionType,
  question,
  expectedAnswer,
  userAnswer,
  confidence = null,
  model = null
) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic,
        questionType,
        question,
        expectedAnswer,
        userAnswer,
        confidence,
        model
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `API error: ${response.status}`)
    }

    return await response.json()

  } catch (error) {
    console.error('Error evaluating answer:', error)
    // Return fallback evaluation
    return {
      is_correct: false,
      score: 0.5,
      feedback: 'Could not evaluate answer. Please review the expected answer.',
      improvement_hint: 'Try to match the key concepts in the expected answer.',
      error: error.message
    }
  }
}
