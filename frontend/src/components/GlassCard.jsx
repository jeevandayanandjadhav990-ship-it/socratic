import { motion } from 'framer-motion'

export default function GlassCard({
  children,
  className = '',
  hover = true,
  flip = false,
  onClick,
  ...props
}) {
  return (
    <motion.div
      className={`
        glass rounded-2xl p-8 shadow-2xl
        ${className}
        ${onClick ? 'cursor-pointer' : ''}
      `}
      onClick={onClick}
      whileHover={hover && !flip ? {
        y: -5,
        scale: 1.02,
        boxShadow: '0 20px 60px rgba(0, 240, 255, 0.2)'
      } : {}}
      whileTap={onClick ? { scale: 0.98 } : {}}
      animate={flip ? {
        rotateY: [0, 90, 180],
        scale: [1, 1.05, 1]
      } : {
        rotateY: 0,
        scale: 1
      }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
      style={{
        transformStyle: 'preserve-3d',
        perspective: '1000px'
      }}
      {...props}
    >
      <div style={{
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden'
      }}>
        {children}
      </div>
    </motion.div>
  )
}
