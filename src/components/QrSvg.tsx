import { useMemo } from 'react'
import { buildQrSvgPath, createQrMatrix } from '../lib/qr.ts'

interface QrSvgProps {
  value: string
  className?: string
  ariaLabel?: string
  quietZone?: number
}

export function QrSvg({ value, className, ariaLabel = 'QR code', quietZone = 4 }: QrSvgProps) {
  const result = useMemo(() => {
    if (!value) return null
    try {
      const matrix = createQrMatrix(value)
      return buildQrSvgPath(matrix, quietZone)
    } catch {
      return null
    }
  }, [value, quietZone])

  if (!result) {
    return (
      <div
        className={`flex items-center justify-center bg-white text-[10px] text-[#686158] ${className ?? ''}`}
      >
        QR unavailable
      </div>
    )
  }

  return (
    <svg
      viewBox={`0 0 ${result.viewBoxSize} ${result.viewBoxSize}`}
      className={`block bg-white ${className ?? ''}`}
      role="img"
      aria-label={ariaLabel}
      shapeRendering="crispEdges"
    >
      <rect width={result.viewBoxSize} height={result.viewBoxSize} fill="#FFFFFF" />
      <path d={result.path} fill="#0F0F0E" />
    </svg>
  )
}
