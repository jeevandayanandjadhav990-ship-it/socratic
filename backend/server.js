import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 8000
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama2'

// Middleware
app.use(cors())
app.use(express.json())

/**
 * Builds the answer evaluation prompt for Ollama
 */
const buildEvaluationPrompt = (topic, questionType, question, expectedAnswer, userAnswer, confidence) => {
  const confidenceLine = confidence ? `User_Confidence: ${confidence}` : ''

  let prompt = `You are an intelligent answer evaluator for a Socratic learning system.

Your task is to evaluate the user's answer fairly and accurately
based on meaning, reasoning, and correctness — not exact wording.

────────────────────────────────────────────
INPUT CONTEXT

Topic: ${topic}
Question_Type: ${questionType}
Question: ${question}

Expected_Answer: ${expectedAnswer}
User_Answer: ${userAnswer}
${confidenceLine}

────────────────────────────────────────────
GENERAL EVALUATION RULES (MANDATORY)

1. Focus on semantic meaning, not exact words.
2. Accept synonyms, paraphrases, and alternate phrasing.
3. Ignore grammar, spelling, and sentence structure mistakes.
4. Allow partial correctness where appropriate.
5. Be strict for factual errors.
6. Be lenient for descriptive and reasoning-based answers.
7. Output ONLY valid JSON.
8. Do NOT include markdown or extra text.

────────────────────────────────────────────
QUESTION-TYPE SPECIFIC RULES

• mcq:
  - Correct only if selected option matches expected answer.

• fill_in_the_blank:
  - Accept equivalent words or phrases.
  - Case-insensitive.
  - Ignore extra spaces.
  - Accept reasonable paraphrases.

• multiple_answer:
  - Full correct only if all correct options selected.
  - Partial credit allowed.

• puzzle:
  - Evaluate correctness of reasoning and final outcome.
  - Partial credit allowed.

• confidence_based:
  - Evaluate answer correctness.
  - Compare confidence with correctness.

• evidence_based:
  - Evaluate if user provides valid supporting evidence.
  - Reasoning is more important than conclusion.

• critical_thinking:
  - Evaluate depth of reasoning, not a single correct answer.
  - Reward logical coherence and insight.

• clarification:
  - Check whether misconception is correctly resolved.

────────────────────────────────────────────
SCORING RULES

Score between 0.0 and 1.0

- 0.90–1.00 → Fully correct
- 0.70–0.89 → Mostly correct
- 0.40–0.69 → Partially correct
- < 0.40 → Incorrect

────────────────────────────────────────────
OUTPUT FORMAT (STRICT JSON ONLY)

{
  "is_correct": true,
  "score": 0.95,
  "feedback": "Your answer is essentially correct. 'Object-Oriented Programming' and 'Object Oriented Programming' are equivalent.",
  "improvement_hint": "For even more precision, you might mention that OOP is a programming paradigm, not just a term."
}

If confidence_based, add: "confidence_alignment": "Good - your confidence matches your accuracy"

────────────────────────────────────────────

Now evaluate the user's answer according to the rules above.
Return ONLY the JSON object, nothing else.`

  return prompt
}

/**
 * Builds the Socratic prompt for Ollama
 */
const buildSocraticPrompt = (topic, currentDepth, questionType, previousQuestion) => {
  const depthDescriptions = {
    0: 'Beginner (no prior knowledge)',
    1: 'Basic understanding',
    2: 'Concept clarity',
    3: 'Application',
    4: 'Analysis',
    5: 'Advanced application',
    6: 'Real-world scenario',
    7: 'Edge cases & trade-offs',
    8: 'Expert reasoning',
    9: 'Extreme application / research-level thinking'
  }

  const depthDesc = depthDescriptions[currentDepth] || `Extreme depth level ${currentDepth}`

  const questionTypeRules = {
    mcq: `• mcq: Exactly 4 options, only ONE correct answer`,
    fill_in_the_blank: `• fill_in_the_blank: One blank, short answer (single word or phrase)`,
    multiple_answer: `• multiple_answer: 4-5 options, more than one correct answer`,
    puzzle: `• puzzle: Requires multi-step reasoning, logical or scenario-based`,
    confidence_based: `• confidence_based: Ask user to answer AND rate confidence (1-5). Include confidence_prompt.`,
    evidence_based: `• evidence_based: Require justification. Include evidence_prompt asking "What evidence supports your answer?"`,
    critical_thinking: `• critical_thinking: Ask "why", "what if", "design", or "evaluate" type questions`,
    clarification: `• clarification: Address common misconceptions at current depth level`
  }

  let prompt = `You are a Socratic tutor generating questions for progressive learning.

🚨 CRITICAL: Generate ONE question that is COMPLETELY DIFFERENT from the previous question. 🚨

────────────────────────────────────────────
INPUT CONTEXT:

Topic: ${topic}
Depth Level: ${currentDepth} (${depthDesc})
Question Format: ${questionType}
Previous Question That Was Already Asked:
"""
${previousQuestion || '(This is the first question)'}
"""

────────────────────────────────────────────
ABSOLUTE REQUIREMENTS (NON-NEGOTIABLE):

1. Output ONLY valid JSON - no text, markdown, or code blocks before/after.
2. This question MUST NOT ask the same thing as the previous one.
3. This question MUST NOT paraphrase or rephrase the previous question.
4. This question MUST introduce a COMPLETELY NEW angle, constraint, application, or scenario.
5. Never ask about the same concept in the same way - even if phrased differently.
6. If depth increases, add significantly more complexity, new edge cases, or new applications.
7. Assume the learner correctly answered the previous question.
8. For empty fields, use empty string "" or empty array [].

STRICTLY AVOID THESE PATTERNS:
❌ Same question with different wording
❌ Slightly harder version of the same concept
❌ The exact same scenario with different numbers
❌ Same context with slightly different parameters
❌ Asking "what if" on the same concept without new depth
❌ Any question that feels like a continuation of the same idea

STRONGLY PRIORITIZE THESE PATTERNS:
✓ Different application of the concept
✓ Opposite or contrasting scenario
✓ Edge case or boundary condition not covered
✓ Different angle or perspective on the topic
✓ Higher-level synthesis combining multiple concepts
✓ Real-world scenario different from previous
✓ Inverse or reverse problem

────────────────────────────────────────────
OUTPUT SCHEMA (STRICT JSON ONLY):

{
  "topic": "string",
  "current_depth": number,
  "question_type": "${questionType}",
  "question": "string - MUST BE NEW AND DIFFERENT",
  "options": [],
  "correct_answer": [],
  "explanation": "string",
  "confidence_prompt": "",
  "evidence_prompt": ""
}

────────────────────────────────────────────
QUESTION TYPE RULES:

${questionTypeRules[questionType] || questionTypeRules.mcq}

────────────────────────────────────────────

⚡ TASK: Generate ONE completely new question at depth ${currentDepth}.
DO NOT repeat or paraphrase the previous question shown above.
Create a question with a genuinely different focus, angle, or application.

Output ONLY the JSON object, nothing else.`

  return prompt
}

/**
 * Normalizes and validates the question response
 */
const normalizeQuestionResponse = (data, topic, currentDepth, questionType) => {
  return {
    topic: data.topic || topic,
    difficulty_level: data.current_depth !== undefined ? data.current_depth : currentDepth,
    question_type: data.question_type || questionType,
    question: data.question || '',
    options: Array.isArray(data.options) ? data.options : [],
    correct_answer: Array.isArray(data.correct_answer) ? data.correct_answer : [],
    explanation: data.explanation || '',
    confidence_prompt: data.confidence_prompt || '',
    evidence_prompt: data.evidence_prompt || ''
  }
}

/**
 * Fallback question if Ollama fails
 */
const getFallbackQuestion = (topic, currentDepth, questionType) => {
  const baseQuestion = {
    topic: topic,
    difficulty_level: currentDepth,
    question_type: questionType,
    question: `Consider the following about ${topic} at depth level ${currentDepth}. What is your understanding?`,
    options: [],
    correct_answer: ['Open-ended response'],
    explanation: 'This is a fallback question. Please ensure Ollama is running and accessible.',
    confidence_prompt: '',
    evidence_prompt: ''
  }

  if (questionType === 'mcq') {
    baseQuestion.options = [
      `Option A: Basic understanding`,
      `Option B: Intermediate understanding`,
      `Option C: Advanced understanding`,
      `Option D: Expert understanding`
    ]
    baseQuestion.correct_answer = ['Option C: Advanced understanding']
  }

  return baseQuestion
}

/**
 * Generate question endpoint
 */
app.post('/api/question', async (req, res) => {
  try {
    const { topic, currentDepth, questionType, previousQuestion, model } = req.body

    if (!topic || currentDepth === undefined || !questionType) {
      return res.status(400).json({ 
        error: 'Missing required fields: topic, currentDepth, questionType' 
      })
    }

    // Get available model (validate and use provided model or get first available)
    let selectedModel = model
    if (!selectedModel) {
      selectedModel = await getAvailableModel()
    } else {
      // Validate that the provided model exists and prefer smaller models
      try {
        const modelsResponse = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
        if (modelsResponse.ok) {
          const modelsData = await modelsResponse.json()
          const availableModels = modelsData.models?.map(m => m.name) || []
          
          if (!availableModels.includes(selectedModel)) {
            console.log(`Model "${selectedModel}" not found. Using smaller available model.`)
            selectedModel = await getAvailableModel()
          } else {
            // Check if selected model is large (like mistral:latest) and prefer smaller
            const isLargeModel = selectedModel.includes('mistral') || 
                                 selectedModel.includes('latest') || 
                                 selectedModel.includes('13b') ||
                                 selectedModel.includes('70b')
            
            if (isLargeModel) {
              const smallerModel = availableModels.find(m => 
                m.includes('qwen') || m.includes('7b') || m.includes('3b')
              )
              if (smallerModel) {
                console.log(`Large model "${selectedModel}" detected. Using smaller model: ${smallerModel}`)
                selectedModel = smallerModel
              }
            }
          }
        }
      } catch (error) {
        console.error('Error validating model, using first available:', error.message)
        selectedModel = await getAvailableModel()
      }
    }
    
    console.log(`Generating question with model: ${selectedModel}`)
    const prompt = buildSocraticPrompt(topic, currentDepth, questionType, previousQuestion || '')

    // Call Ollama API
    const ollamaResponse = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: selectedModel,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.7,
          top_p: 0.9,
        }
      }),
    })

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text().catch(() => '')
      let errorData = {}
      try {
        errorData = JSON.parse(errorText)
      } catch (e) {
        // Not JSON, use text as is
      }
      
      if (ollamaResponse.status === 404) {
        // Try to get available models for error message
        let availableModels = 'unknown'
        try {
          const modelsResponse = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
          if (modelsResponse.ok) {
            const modelsData = await modelsResponse.json()
            availableModels = modelsData.models?.map(m => m.name).join(', ') || 'none'
          }
        } catch (e) {
          // Ignore
        }
        throw new Error(`Model "${selectedModel}" not found. Available models: ${availableModels}. Please install the model or use a different one.`)
      }
      
      // Handle memory errors - try to use a smaller model
      if (ollamaResponse.status === 500 && errorData.error && errorData.error.includes('memory')) {
        console.log(`Model "${selectedModel}" requires too much memory. Trying to find a smaller model...`)
        
        // Get all available models and try the first one
        try {
          const modelsResponse = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
          if (modelsResponse.ok) {
            const modelsData = await modelsResponse.json()
            const availableModels = modelsData.models?.map(m => m.name) || []
            
            // Try qwen2.5:7b-instruct first (smaller model), then any other available
            const smallerModel = availableModels.find(m => m.includes('qwen') || m.includes('7b')) || availableModels[0]
            
            if (smallerModel && smallerModel !== selectedModel) {
              console.log(`Retrying with smaller model: ${smallerModel}`)
              // Retry with smaller model
              const retryResponse = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  model: smallerModel,
                  prompt: prompt,
                  stream: false,
                  format: 'json',
                  options: {
                    temperature: 0.7,
                    top_p: 0.9,
                  }
                }),
              })
              
              if (retryResponse.ok) {
                const retryData = await retryResponse.json()
                let retryResponseText = retryData.response || ''
                retryResponseText = retryResponseText.trim()
                if (retryResponseText.startsWith('```json')) {
                  retryResponseText = retryResponseText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
                } else if (retryResponseText.startsWith('```')) {
                  retryResponseText = retryResponseText.replace(/```\n?/g, '')
                }
                
                const retryQuestionData = JSON.parse(retryResponseText)
                const normalizedQuestion = normalizeQuestionResponse(retryQuestionData, topic, currentDepth, questionType)
                return res.json(normalizedQuestion)
              }
            }
          }
        } catch (e) {
          console.error('Error trying smaller model:', e.message)
        }
        
        throw new Error(`All available models require too much memory (you have 2.5 GiB available). Available models: ${availableModels.join(', ')}. Please install a smaller model by running: ollama pull phi-2 (or tinyllama, qwen2.5:1.5b, gemma:2b). See INSTALL_SMALL_MODEL.md for details.`)
      }
      
      throw new Error(`Ollama API error: ${ollamaResponse.status} ${ollamaResponse.statusText}. ${errorData.error || errorText}`)
    }

    const data = await ollamaResponse.json()
    
    // Extract and clean response text
    let responseText = data.response || ''
    responseText = responseText.trim()
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/```\n?/g, '')
    }

    // Parse JSON
    let questionData
    try {
      questionData = JSON.parse(responseText)
    } catch (parseError) {
      console.error('Failed to parse JSON response:', responseText)
      throw new Error('Invalid JSON response from Ollama. Make sure the model supports JSON format.')
    }

    // Normalize response
    const normalizedQuestion = normalizeQuestionResponse(questionData, topic, currentDepth, questionType)
    
    res.json(normalizedQuestion)

  } catch (error) {
    console.error('Error generating question:', error)
    
    // Return fallback question
    const fallback = getFallbackQuestion(
      req.body.topic || 'Unknown',
      req.body.currentDepth || 0,
      req.body.questionType || 'mcq'
    )
    
    res.status(500).json({
      ...fallback,
      error: error.message
    })
  }
})

/**
 * Evaluate answer endpoint
 */
app.post('/api/evaluate', async (req, res) => {
  try {
    const { topic, questionType, question, expectedAnswer, userAnswer, confidence, model } = req.body

    if (!topic || !questionType || !question || !expectedAnswer || userAnswer === undefined) {
      return res.status(400).json({
        error: 'Missing required fields: topic, questionType, question, expectedAnswer, userAnswer'
      })
    }

    // Get available model
    let selectedModel = model
    if (!selectedModel) {
      selectedModel = await getAvailableModel()
    }

    console.log(`Evaluating answer with model: ${selectedModel}`)
    const prompt = buildEvaluationPrompt(topic, questionType, question, expectedAnswer, userAnswer, confidence)

    // Call Ollama API
    const ollamaResponse = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: selectedModel,
        prompt: prompt,
        stream: false,
        format: 'json',
        options: {
          temperature: 0.5, // Lower temperature for more consistent evaluation
          top_p: 0.9,
        }
      }),
    })

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text().catch(() => '')
      console.error('Ollama evaluation error:', errorText)
      throw new Error(`Ollama API error: ${ollamaResponse.status}`)
    }

    const data = await ollamaResponse.json()

    // Extract and clean response text
    let responseText = data.response || ''
    responseText = responseText.trim()
    if (responseText.startsWith('```json')) {
      responseText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '')
    } else if (responseText.startsWith('```')) {
      responseText = responseText.replace(/```\n?/g, '')
    }

    // Parse JSON
    let evaluationData
    try {
      evaluationData = JSON.parse(responseText)
    } catch (parseError) {
      console.error('Failed to parse evaluation response:', responseText)
      // Return a fallback evaluation
      evaluationData = {
        is_correct: userAnswer.toLowerCase().includes(expectedAnswer.toLowerCase()),
        score: 0.5,
        feedback: 'Unable to evaluate with AI. Please review the expected answer.',
        improvement_hint: 'Try to match the key concepts in the expected answer.'
      }
    }

    // Ensure required fields
    const evaluation = {
      is_correct: evaluationData.is_correct !== false,
      score: evaluationData.score || 0.5,
      feedback: evaluationData.feedback || 'Answer evaluated.',
      improvement_hint: evaluationData.improvement_hint || '',
      confidence_alignment: evaluationData.confidence_alignment || ''
    }

    res.json(evaluation)

  } catch (error) {
    console.error('Error evaluating answer:', error)

    // Return fallback evaluation
    const { userAnswer, expectedAnswer } = req.body
    const simpleMatch = userAnswer?.toLowerCase().includes(expectedAnswer?.toLowerCase())

    res.status(200).json({
      is_correct: simpleMatch || false,
      score: simpleMatch ? 0.8 : 0.3,
      feedback: 'Answer evaluation service temporarily unavailable. Using basic matching.',
      improvement_hint: 'Try to match the key concepts more closely.',
      error: error.message
    })
  }
})

/**
 * Check Ollama connection
 */
app.get('/api/health', async (req, res) => {
  try {
    // Create timeout controller
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)
    
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    const isConnected = response.ok
    
    res.json({
      ollamaConnected: isConnected,
      ollamaUrl: OLLAMA_BASE_URL,
      defaultModel: DEFAULT_MODEL,
      backendRunning: true
    })
  } catch (error) {
    console.error('Health check error:', error.message)
    const isConnectionRefused = error.code === 'ECONNREFUSED' || error.message.includes('ECONNREFUSED')
    const isTimeout = error.name === 'AbortError' || error.message.includes('aborted')
    
    res.json({
      ollamaConnected: false,
      ollamaUrl: OLLAMA_BASE_URL,
      defaultModel: DEFAULT_MODEL,
      backendRunning: true,
      error: error.message,
      suggestion: isConnectionRefused
        ? 'Ollama is not running. Please start Ollama on http://localhost:11434'
        : isTimeout
        ? 'Connection to Ollama timed out. Check if Ollama is running.'
        : 'Unable to connect to Ollama. Check if it\'s running.'
    })
  }
})

/**
 * Get available Ollama models
 */
app.get('/api/models', async (req, res) => {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
    if (!response.ok) {
      throw new Error('Failed to fetch models')
    }
    const data = await response.json()
    const models = data.models?.map(model => model.name) || []
    res.json({ models, defaultModel: models.length > 0 ? models[0] : DEFAULT_MODEL })
  } catch (error) {
    console.error('Error fetching models:', error)
    res.status(500).json({ models: [], error: error.message })
  }
})

/**
 * Get the smallest available model to avoid memory issues
 * Prioritizes: 1.5b > 3b > 1b > 7b > others
 */
const getAvailableModel = async () => {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
    if (response.ok) {
      const data = await response.json()
      const models = data.models?.map(model => model.name) || []
      if (models.length > 0) {
        // Prioritize smallest models first (1.5b, 3b, 1b, then 7b)
        const modelPriority = [
          m => m.includes('1.5b') || m.includes('1.5B'),
          m => m.includes('3b') || m.includes('3B'),
          m => m.includes('1b') || m.includes('1B'),
          m => m.includes('phi'), // Phi models are usually small
          m => m.includes('tiny'),
          m => m.includes('small'),
          m => m.includes('7b') || m.includes('7B'),
          m => m.includes('qwen') && !m.includes('7b'), // qwen but not 7b
        ]
        
        let modelToUse = null
        for (const priorityCheck of modelPriority) {
          modelToUse = models.find(priorityCheck)
          if (modelToUse) {
            console.log(`Found small model: ${modelToUse}`)
            break
          }
        }
        
        // If no small model found, use first available
        if (!modelToUse) {
          modelToUse = models[0]
          console.warn(`No small model found. Using: ${modelToUse} (may cause memory issues)`)
        }
        
        console.log(`Using model: ${modelToUse} (available: ${models.join(', ')})`)
        return modelToUse
      }
    }
  } catch (error) {
    console.error('Error fetching available models:', error.message)
  }
  return DEFAULT_MODEL
}

// Start server
app.listen(PORT, async () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`)
  console.log(`📡 Ollama URL: ${OLLAMA_BASE_URL}`)
  
  // Check Ollama connection on startup
  try {
    const testResponse = await fetch(`${OLLAMA_BASE_URL}/api/tags`)
    if (testResponse.ok) {
      const data = await testResponse.json()
      const models = data.models?.map(model => model.name) || []
      const modelToUse = await getAvailableModel()
      console.log(`✅ Ollama connected! Available models: ${models.join(', ')}`)
      console.log(`🤖 Using model: ${modelToUse}`)
    } else {
      console.log(`⚠️  Ollama responded with status ${testResponse.status}`)
    }
  } catch (error) {
    console.log(`❌ Cannot connect to Ollama at ${OLLAMA_BASE_URL}`)
    console.log(`   Error: ${error.message}`)
    console.log(`   Make sure Ollama is running: ollama serve`)
  }
})
