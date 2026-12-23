import { AnimatePresence, motion } from 'motion/react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

export interface ToastItem {
  id: string
  kind: 'success' | 'error' | 'info'
  message: string
}

interface ToastStackProps {
  toasts: ToastItem[]
  onDismiss: (id: string) => void
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-5 sm:right-5 sm:items-end"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon =
            toast.kind === 'success'
              ? CheckCircle2
              : toast.kind === 'error'
                ? AlertCircle
                : Info
          const tone =
            toast.kind === 'success'
              ? 'border-success/25 bg-[#0A0A0B]/95 text-white'
              : toast.kind === 'error'
                ? 'border-red-500/35 bg-[#1F0B0D]/95 text-red-100'
                : 'border-white/15 bg-[#0A0A0B]/95 text-white'
          const iconTone =
            toast.kind === 'success'
              ? 'text-emerald-400'
              : toast.kind === 'error'
                ? 'text-red-400'
                : 'text-white/70'

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs font-medium shadow-float backdrop-blur-md ${tone}`}
            >
              <Icon className={`size-4 shrink-0 ${iconTone}`} aria-hidden="true" />
              <span className="leading-snug">{toast.message}</span>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="ml-1 rounded-lg p-1 text-white/50 transition hover:bg-white/10 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
