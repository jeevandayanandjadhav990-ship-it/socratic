import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from '../components/GlassCard'
import AnimatedButton from '../components/AnimatedButton'

const topics = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'History',
  'Philosophy',
  'Literature',
  'Computer Science',
]

export default function TopicSelectionScreen({ onTopicSelect, onBack }) {
  const [selectedTopic, setSelectedTopic] = useState(null)

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold text-white mb-4">Choose Your Topic</h2>
          <p className="text-gray-400">Select a subject to begin your Socratic journey</p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <AnimatePresence>
            {topics.map((topic, index) => (
              <motion.div
                key={topic}
                initial={{ opacity: 0, scale: 0.8, rotateY: -90 }}
                animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                exit={{ opacity: 0, scale: 0.8, rotateY: 90 }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                style={{ perspective: '1000px' }}
              >
                <GlassCard
                  hover={true}
                  className={`h-32 flex items-center justify-center transition-all ${
                    selectedTopic === topic 
                      ? 'border-2 border-neon-blue bg-neon-blue/10' 
                      : ''
                  }`}
                  onClick={() => {
                    setSelectedTopic(topic)
                    console.log('Topic selected:', topic)
                  }}
                >
                  <motion.div
                    className="text-xl font-semibold text-center pointer-events-none"
                    animate={selectedTopic === topic ? { scale: 1.05 } : { scale: 1 }}
                  >
                    {topic}
                  </motion.div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="flex justify-center gap-4">
          <AnimatedButton onClick={onBack} variant="secondary">
            Back
          </AnimatedButton>
          
          {selectedTopic && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <AnimatedButton
                onClick={() => onTopicSelect(selectedTopic)}
                variant="primary"
              >
                Continue with {selectedTopic}
              </AnimatedButton>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}

