function mixWithWhite(hex: string, ratio = 0.45): string {
  const clean = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#10B981'
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  const nr = Math.round(r + (255 - r) * ratio)
  const ng = Math.round(g + (255 - g) * ratio)
  const nb = Math.round(b + (255 - b) * ratio)
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`
}

/**
 * Dynamically imports canvas-confetti so guest pages (/h/:slug and /g) never download it.
 */
export async function fireBrandConfetti(brandColor: string): Promise<void> {
  if (typeof window === 'undefined') return
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

  const confettiModule = await import('canvas-confetti')
  const confetti = confettiModule.default
  const base = /^#[0-9a-fA-F]{6}$/.test(brandColor) ? brandColor : '#1E3A34'
  const colors = [base, mixWithWhite(base, 0.38), '#10B981', '#0A0A0B', '#F4F4F5']

  confetti({
    particleCount: 55,
    spread: 68,
    startVelocity: 32,
    gravity: 0.95,
    ticks: 180,
    origin: { x: 0.5, y: 0.62 },
    colors,
    scalar: 0.9,
    disableForReducedMotion: true,
  })
}
