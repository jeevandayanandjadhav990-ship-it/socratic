import { motion } from 'framer-motion'

const levels = [
  'Basic',
  'Understanding',
  'Apply',
  'Analyze',
  'Evaluate',
  'Deep Thinking'
]

export default function ProgressBar({ currentLevel = 1 }) {
  const progress = ((currentLevel - 1) / (levels.length - 1)) * 100

  return (
    <div className="fixed right-8 top-1/2 -translate-y-1/2 z-50">
      <div className="flex flex-col items-center gap-4">
        <div className="text-sm text-gray-400 mb-2">Cognitive Depth</div>
        
        {/* Vertical progress bar */}
        <div className="relative w-2 h-64 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            className="absolute bottom-0 w-full bg-gradient-to-t from-neon-blue via-neon-purple to-neon-green rounded-full"
            initial={{ height: 0 }}
            animate={{ height: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            style={{
              boxShadow: `0 0 20px rgba(0, 240, 255, 0.5)`
            }}
          />
        </div>

        {/* Level indicator */}
        <motion.div
          key={currentLevel}
          className="text-xs text-neon-blue font-semibold"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {levels[currentLevel - 1] || levels[0]}
        </motion.div>
      </div>
    </div>
  )
}

