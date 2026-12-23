import { ArrowLeft } from 'lucide-react'

export const b1zFocusRing =
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

export function B1zMark({ className = 'size-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" className="fill-primary" />
      <path
        d="M7 6v12M7 12h5a3 3 0 0 1 0 6H7"
        className="fill-none stroke-primary-foreground"
        strokeWidth="2.2"
        strokeLinecap="square"
      />
      <rect x="15.4" y="6" width="2.6" height="2.6" className="fill-success" />
    </svg>
  )
}

export function B1zBackLink() {
  return (
    <a
      href="https://b1z.app/"
      aria-label="Back to b1z.app"
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${b1zFocusRing}`}
    >
      <ArrowLeft className="size-3.5" aria-hidden="true" />
      <B1zMark className="size-5" />
      <span className="font-semibold tracking-[-0.03em] text-foreground">
        b1z<span className="text-muted-foreground">.app</span>
      </span>
    </a>
  )
}

export function LiveStatusPill({ label = '£0/mo • Live KV' }: { label?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-success/20 bg-success-soft px-2.5 py-1 text-[11px] font-medium text-success">
      <span className="relative flex size-1.5" aria-hidden="true">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-65 motion-reduce:hidden" />
        <span className="relative inline-flex size-1.5 rounded-full bg-success" />
      </span>
      {label}
    </span>
  )
}
