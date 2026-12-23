import type { PointerEvent, ReactNode } from 'react'
import { motion } from 'motion/react'

interface SpotlightCardProps {
  children: ReactNode
  className?: string
  delay?: number
}

/**
 * Builder section card matching b1z.app's hairline card + GPU-friendly sheen pattern.
 * Pointer coordinates update CSS custom properties directly on the DOM node (zero React re-renders).
 */
export function SpotlightCard({ children, className = '', delay = 0 }: SpotlightCardProps) {
  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      className={`group relative overflow-hidden rounded-2xl border border-hairline bg-card p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6 ${className}`}
    >
      {/* Subtle radial border glow */}
      <span
        aria-hidden="true"
        className="sheen-border pointer-events-none absolute -inset-px rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          WebkitMask:
            'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
          padding: '1px',
        }}
      />
      {/* Surface sheen */}
      <span
        aria-hidden="true"
        className="sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />
      <div className="relative z-10">{children}</div>
    </motion.section>
  )
}
