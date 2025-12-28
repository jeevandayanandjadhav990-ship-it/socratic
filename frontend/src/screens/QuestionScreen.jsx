import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from '../components/GlassCard'
import AnimatedButton from '../components/AnimatedButton'
import ConfidenceSlider from '../components/ConfidenceSlider'
import { evaluateAnswer } from '../services/apiService'

// Helper function to normalize and compare answers
const normalizeAnswer = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[-_\s]+/g, ' ') // Normalize hyphens and underscores to spaces
    .replace(/\s+/g, ' ')      // Normalize multiple spaces to single space
    .replace(/[^\w\s]/g, '')   // Remove special characters except spaces
    .trim()
}

// Check if user answer matches any correct answer (fuzzy matching)
const isAnswerCorrect = (userAns, correctAnswers) => {
  const normalizedUserAns = normalizeAnswer(userAns)

  return correctAnswers.some(correctAns => {
    const normalizedCorrectAns = normalizeAnswer(correctAns)

    // Exact match after normalization
    if (normalizedUserAns === normalizedCorrectAns) {
      return true
    }

    // Check if user answer is a substring or contains all key words
    const correctWords = normalizedCorrectAns.split(' ').filter(w => w.length > 0)
    const userWords = new Set(normalizedUserAns.split(' ').filter(w => w.length > 0))

    // If user provided at least 80% of the correct words
    const matchedWords = correctWords.filter(w => userWords.has(w)).length
    if (correctWords.length > 0 && (matchedWords / correctWords.length) >= 0.7) {
      return true
    }

    return false
  })
}

export default function QuestionScreen({
  question,
  onAnswerSubmit,
  onNext,
  onBack
}) {
  const [selectedAnswers, setSelectedAnswers] = useState([])
  const [showAnswer, setShowAnswer] = useState(false)
  const [userAnswer, setUserAnswer] = useState('')
  const [confidence, setConfidence] = useState(3)
  const [evidence, setEvidence] = useState('')
  const [isCorrect, setIsCorrect] = useState(null)
  const [evaluation, setEvaluation] = useState(null)
  const [isEvaluating, setIsEvaluating] = useState(false)

  if (!question) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-16 h-16 border-4 border-neon-blue border-t-transparent rounded-full mx-auto"
          />
          <p className="text-gray-400">Generating question...</p>
        </div>
      </div>
    )
  }

  const handleMCQSelect = (option) => {
    if (question.question_type === 'multiple_answer') {
      setSelectedAnswers(prev =>
        prev.includes(option)
          ? prev.filter(a => a !== option)
          : [...prev, option]
      )
    } else {
      setSelectedAnswers([option])
    }
  }

  const handleSubmit = async () => {
    setIsEvaluating(true)
    let correct = false
    let eval_result = null

    try {
      if (question.question_type === 'mcq' || question.question_type === 'multiple_answer') {
        // MCQ/Multiple choice - use local validation
        const correctSet = new Set(question.correct_answer)
        const selectedSet = new Set(selectedAnswers)
        correct = correctSet.size === selectedSet.size &&
                  [...correctSet].every(a => selectedSet.has(a))
      } else {
        // For other question types, use backend semantic evaluation
        const answerToEval = question.question_type === 'evidence_based'
          ? `${userAnswer}\n\nEvidence: ${evidence}`
          : userAnswer

        eval_result = await evaluateAnswer(
          question.topic || 'Unknown',
          question.question_type,
          question.question,
          question.correct_answer.join(', '),
          answerToEval,
          question.question_type === 'confidence_based' ? confidence : null
        )

        correct = eval_result.is_correct
        setEvaluation(eval_result)
      }
    } catch (error) {
      console.error('Error during evaluation:', error)
      // Fallback to simple validation
      correct = isAnswerCorrect(userAnswer, question.correct_answer)
    } finally {
      setIsEvaluating(false)
    }

    setIsCorrect(correct)
    setShowAnswer(true)
  }

  const handleNext = () => {
    setShowAnswer(false)
    setSelectedAnswers([])
    setUserAnswer('')
    setEvidence('')
    setIsCorrect(null)
    onNext?.()
  }

  const renderQuestionContent = () => {
    switch (question.question_type) {
      case 'mcq':
      case 'multiple_answer':
        return (
          <div className="space-y-4">
            {question.options?.map((option, index) => {
              const isSelected = selectedAnswers.includes(option)
              const isCorrectOption = question.correct_answer.includes(option)
              const showResult = showAnswer && isCorrectOption

              return (
                <motion.button
                  key={index}
                  onClick={() => !showAnswer && handleMCQSelect(option)}
                  disabled={showAnswer}
                  className={`
                    w-full p-4 rounded-lg text-left glass
                    ${isSelected ? 'border-2 border-neon-blue' : 'border border-gray-600'}
                    ${showResult ? 'bg-green-500/20 border-green-500' : ''}
                    ${showAnswer && isSelected && !isCorrectOption ? 'bg-red-500/20 border-red-500' : ''}
                    transition-all
                  `}
                  whileHover={!showAnswer ? { scale: 1.02, x: 5 } : {}}
                  whileTap={!showAnswer ? { scale: 0.98 } : {}}
                  animate={
                    showAnswer && isSelected && !isCorrectOption
                      ? { x: [0, -10, 10, -10, 10, 0] }
                      : {}
                  }
                >
                  <span className="text-white">{option}</span>
                </motion.button>
              )
            })}
          </div>
        )

      case 'fill_in_the_blank':
        return (
          <div className="space-y-4">
            <motion.input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showAnswer}
              className="w-full p-4 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none"
              placeholder="Type your answer here..."
              whileFocus={{ scale: 1.02 }}
            />
          </div>
        )

      case 'confidence_based':
        return (
          <div className="space-y-6">
            <motion.input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showAnswer}
              className="w-full p-4 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none"
              placeholder="Your answer..."
              whileFocus={{ scale: 1.02 }}
            />
            <ConfidenceSlider onConfidenceChange={setConfidence} />
          </div>
        )

      case 'evidence_based':
        return (
          <div className="space-y-4">
            <motion.input
              type="text"
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showAnswer}
              className="w-full p-4 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none"
              placeholder="Your answer..."
              whileFocus={{ scale: 1.02 }}
            />
            <motion.textarea
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              disabled={showAnswer}
              className="w-full p-4 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none min-h-[100px]"
              placeholder="What evidence supports your answer?"
              whileFocus={{ scale: 1.02 }}
            />
          </div>
        )

      case 'puzzle':
      case 'critical_thinking':
      case 'clarification':
        return (
          <div className="space-y-4">
            <motion.textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              disabled={showAnswer}
              className="w-full p-4 rounded-lg glass border border-gray-600 text-white bg-transparent focus:border-neon-blue focus:outline-none min-h-[150px]"
              placeholder="Your thoughtful response..."
              whileFocus={{ scale: 1.02 }}
            />
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen p-8 flex items-center justify-center">
      <div className="max-w-4xl w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="flex justify-between items-center mb-4">
            <AnimatedButton onClick={onBack} variant="ghost" className="text-sm">
              ← Back
            </AnimatedButton>
            <div className="text-sm text-gray-400">
              Level {question.difficulty_level} • {question.question_type}
            </div>
          </div>
        </motion.div>

        <GlassCard className="mb-6" flip={showAnswer}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <h3 className="text-2xl font-bold text-white mb-6">
              {question.question}
            </h3>

            {renderQuestionContent()}

            {showAnswer && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 rounded-lg glass border border-neon-blue space-y-4"
              >
                {/* Score and Status */}
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-lg font-semibold ${
                      isCorrect ? 'text-green-400' :
                      ['critical_thinking', 'puzzle', 'evidence_based', 'clarification'].includes(question.question_type) ? 'text-neon-blue' :
                      'text-red-400'
                    }`}>
                      {isCorrect ? '✓ Correct' :
                       ['critical_thinking', 'puzzle', 'evidence_based', 'clarification'].includes(question.question_type) ? '📝 Feedback' :
                       '✗ Incorrect'}
                    </span>
                  </div>

                  {/* Evaluation Score */}
                  {evaluation && evaluation.score !== undefined && (
                    <div className="mb-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">Evaluation Score:</span>
                        <span className={`text-lg font-bold ${
                          evaluation.score >= 0.9 ? 'text-green-400' :
                          evaluation.score >= 0.7 ? 'text-neon-green' :
                          evaluation.score >= 0.4 ? 'text-neon-purple' :
                          'text-red-400'
                        }`}>
                          {Math.round(evaluation.score * 100)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${evaluation.score * 100}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                          className={`h-2 rounded-full ${
                            evaluation.score >= 0.9 ? 'bg-green-400' :
                            evaluation.score >= 0.7 ? 'bg-neon-green' :
                            evaluation.score >= 0.4 ? 'bg-neon-purple' :
                            'bg-red-400'
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Expected Answer */}
                {question.correct_answer && question.correct_answer.length > 0 && (
                  <div>
                    <p className="text-gray-300">
                      <strong>Expected Answer:</strong> {question.correct_answer.join(', ')}
                    </p>
                  </div>
                )}

                {/* AI Feedback */}
                {evaluation && evaluation.feedback && (
                  <div className="bg-neon-blue/5 border border-neon-blue/30 rounded p-3">
                    <p className="text-gray-200 text-sm">
                      <strong>Feedback:</strong> {evaluation.feedback}
                    </p>
                  </div>
                )}

                {/* Improvement Hint */}
                {evaluation && evaluation.improvement_hint && (
                  <div className="bg-neon-purple/5 border border-neon-purple/30 rounded p-3">
                    <p className="text-gray-300 text-sm">
                      <strong>Tip:</strong> {evaluation.improvement_hint}
                    </p>
                  </div>
                )}

                {/* Confidence Alignment */}
                {evaluation && evaluation.confidence_alignment && (
                  <div className="bg-neon-green/5 border border-neon-green/30 rounded p-3">
                    <p className="text-gray-300 text-sm">
                      {evaluation.confidence_alignment}
                    </p>
                  </div>
                )}

                {/* Question Explanation */}
                {question.explanation && (
                  <div>
                    <p className="text-gray-400 text-sm">
                      <strong>Learn More:</strong> {question.explanation}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        </GlassCard>

        <div className="flex justify-center gap-4">
          {!showAnswer ? (
            <AnimatedButton
              onClick={handleSubmit}
              variant="primary"
              disabled={
                (question.question_type === 'mcq' || question.question_type === 'multiple_answer')
                  ? selectedAnswers.length === 0
                  : !userAnswer.trim()
              }
            >
              Submit Answer
            </AnimatedButton>
          ) : (
            <AnimatedButton onClick={handleNext} variant="primary">
              Next Question
            </AnimatedButton>
          )}
        </div>
      </div>
    </div>
  )
}
