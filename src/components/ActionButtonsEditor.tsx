import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { MAX_BUTTONS, type QuickAction } from '../shared/types.ts'

interface ActionButtonsEditorProps {
  buttons: QuickAction[]
  onChange: (next: QuickAction[]) => void
}

export function ActionButtonsEditor({ buttons, onChange }: ActionButtonsEditorProps) {
  const updateLabel = (index: number, label: string) => {
    const next = buttons.map((btn, idx) => (idx === index ? { ...btn, label } : btn))
    onChange(next)
  }

  const removeButton = (index: number) => {
    onChange(buttons.filter((_, idx) => idx !== index))
  }

  const moveButton = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= buttons.length) return
    const next = [...buttons]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    onChange(next)
  }

  const addButton = () => {
    if (buttons.length >= MAX_BUTTONS) return
    const id = `act-${Date.now().toString(36)}`
    onChange([...buttons, { id, label: 'New Request' }])
  }

  return (
    <div className="space-y-2">
      {buttons.map((btn, index) => (
        <div
          key={btn.id}
          className="flex items-center gap-1.5 rounded-xl border border-hairline bg-canvas/70 px-2.5 py-1.5 transition-colors focus-within:border-foreground/30 focus-within:bg-card"
        >
          <input
            type="text"
            value={btn.label}
            maxLength={60}
            onChange={(e) => updateLabel(index, e.target.value)}
            placeholder="Button label"
            className="min-w-0 flex-1 bg-transparent py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
          />
          <button
            type="button"
            onClick={() => moveButton(index, -1)}
            disabled={index === 0}
            aria-label="Move up"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-30"
          >
            <ArrowUp className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => moveButton(index, 1)}
            disabled={index === buttons.length - 1}
            aria-label="Move down"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:opacity-30"
          >
            <ArrowDown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => removeButton(index)}
            aria-label="Remove button"
            className="rounded-lg p-1.5 text-muted-foreground transition hover:bg-red-50 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addButton}
        disabled={buttons.length >= MAX_BUTTONS}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-input px-3 py-2 text-xs font-medium text-muted-foreground transition hover:border-foreground/30 hover:bg-canvas hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="size-3.5" />
        Add Quick Request ({buttons.length}/{MAX_BUTTONS})
      </button>
    </div>
  )
}
