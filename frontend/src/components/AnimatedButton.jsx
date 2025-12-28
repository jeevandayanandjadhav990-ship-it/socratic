import { motion } from 'framer-motion'

export default function AnimatedButton({ 
  children, 
  onClick, 
  variant = 'primary',
  className = '',
  disabled = false 
}) {
  const variants = {
    primary: 'bg-gradient-to-r from-neon-blue to-neon-purple text-white',
    secondary: 'glass text-white border border-neon-blue',
    ghost: 'text-neon-blue hover:bg-glass'
  }

  return (
    <motion.button
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variants[variant]} 
        px-8 py-4 rounded-lg font-semibold text-lg
        disabled:opacity-50 disabled:cursor-not-allowed
        ${className}
      `}
      whileHover={{ 
        scale: 1.05,
        y: -2,
        boxShadow: '0 10px 30px rgba(0, 240, 255, 0.3)'
      }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 400, damping: 17 }}
    >
      {children}
    </motion.button>
  )
}

