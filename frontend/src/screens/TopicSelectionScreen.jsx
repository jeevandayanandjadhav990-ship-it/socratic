import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import GlassCard from '../components/GlassCard'
import AnimatedButton from '../components/AnimatedButton'

const courses = {
  'Mathematics': ['Algebra', 'Geometry', 'Calculus', 'Statistics', 'Linear Algebra'],
  'Physics': ['Mechanics', 'Thermodynamics', 'Electromagnetism', 'Quantum Physics', 'Optics'],
  'Chemistry': ['Organic Chemistry', 'Inorganic Chemistry', 'Physical Chemistry', 'Biochemistry', 'Analytical Chemistry'],
  'Biology': ['Cell Biology', 'Genetics', 'Ecology', 'Evolution', 'Molecular Biology'],
  'History': ['Ancient History', 'Medieval History', 'Modern History', 'World History', 'Cultural History'],
  'Philosophy': ['Epistemology', 'Ethics', 'Metaphysics', 'Logic', 'Philosophy of Mind'],
  'Literature': ['Poetry', 'Novels', 'Drama', 'Literary Criticism', 'Creative Writing'],
  'Computer Science': ['Data Structures', 'Algorithms', 'Web Development', 'Machine Learning', 'Database Design'],
}

export default function TopicSelectionScreen({ onTopicSelect, onBack }) {
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedSubcourse, setSelectedSubcourse] = useState(null)

  const handleCourseSelect = (course) => {
    setSelectedCourse(course)
    setSelectedSubcourse(null) // Reset subcourse when changing course
  }

  const handleSubcourseSelect = (subcourse) => {
    setSelectedSubcourse(subcourse)
  }

  const handleContinue = () => {
    if (selectedCourse && selectedSubcourse) {
      onTopicSelect(`${selectedCourse} - ${selectedSubcourse}`)
    }
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl font-bold text-white mb-4">Choose Your Learning Path</h2>
          <p className="text-gray-400">
            {!selectedCourse
              ? 'Select a course to begin your Socratic journey'
              : 'Choose a specific topic within ' + selectedCourse}
          </p>
        </motion.div>

        {/* Course Selection */}
        {!selectedCourse ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <AnimatePresence>
              {Object.keys(courses).map((course, index) => (
                <motion.div
                  key={course}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: index * 0.05, duration: 0.4 }}
                >
                  <GlassCard
                    hover={true}
                    className="h-32 flex items-center justify-center transition-all cursor-pointer"
                    onClick={() => handleCourseSelect(course)}
                  >
                    <motion.div
                      className="text-lg font-semibold text-center pointer-events-none"
                      whileHover={{ scale: 1.05 }}
                    >
                      {course}
                    </motion.div>
                  </GlassCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          /* Subcourse Selection */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <div className="mb-8">
              <button
                onClick={() => handleCourseSelect(null)}
                className="text-neon-blue hover:text-neon-purple transition-colors mb-6 flex items-center gap-2"
              >
                ← Change Course
              </button>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatePresence>
                  {courses[selectedCourse].map((subcourse, index) => (
                    <motion.div
                      key={subcourse}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      transition={{ delay: index * 0.05, duration: 0.3 }}
                    >
                      <GlassCard
                        hover={true}
                        className={`p-6 transition-all cursor-pointer ${
                          selectedSubcourse === subcourse
                            ? 'border-2 border-neon-blue bg-neon-blue/10'
                            : ''
                        }`}
                        onClick={() => handleSubcourseSelect(subcourse)}
                      >
                        <motion.div
                          className="text-center pointer-events-none"
                          animate={selectedSubcourse === subcourse ? { scale: 1.05 } : { scale: 1 }}
                        >
                          <p className="text-white font-semibold">{subcourse}</p>
                          <p className="text-gray-400 text-sm mt-2">in {selectedCourse}</p>
                        </motion.div>
                      </GlassCard>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 mt-12">
          <AnimatedButton onClick={onBack} variant="secondary">
            Back
          </AnimatedButton>

          {selectedCourse && selectedSubcourse && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              <AnimatedButton
                onClick={handleContinue}
                variant="primary"
              >
                Continue with {selectedSubcourse}
              </AnimatedButton>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
