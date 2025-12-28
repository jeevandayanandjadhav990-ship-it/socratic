import { useState } from 'react'
import { motion } from 'framer-motion'

export default function ConfidenceSlider({ onConfidenceChange }) {
  const [confidence, setConfidence] = useState(3)

  const handleChange = (value) => {
    setConfidence(value)
    onConfidenceChange?.(value)
  }

  return (
    <div className="w-full space-y-4">
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Rate your confidence (1-5)
      </label>
      
      <div className="relative py-4">
        <input
          type="range"
          min="1"
          max="5"
          value={confidence}
          onChange={(e) => handleChange(parseInt(e.target.value))}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
          style={{
            background: `linear-gradient(to right, #00f0ff 0%, #00f0ff ${((confidence - 1) / 4) * 100}%, #333 ${((confidence - 1) / 4) * 100}%, #333 100%)`
          }}
        />
        
        {/* Value indicator */}
        <motion.div
          className="absolute -top-8 text-neon-blue font-bold text-xl"
          style={{ left: `calc(${((confidence - 1) / 4) * 100}% - 10px)` }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 0.3 }}
        >
          {confidence}
        </motion.div>
      </div>

      <div className="flex justify-between text-xs text-gray-500">
        <span>Not confident</span>
        <span>Very confident</span>
      </div>
    </div>
  )
}

