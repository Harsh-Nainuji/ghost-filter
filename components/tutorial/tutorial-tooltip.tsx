'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { Sparkles, ChevronRight, ChevronLeft, X, ShieldCheck } from 'lucide-react'
import type { TutorialStep } from './tutorial-steps'

interface TutorialTooltipProps {
  step: TutorialStep
  targetElement: HTMLElement | null
  currentStepIndex: number
  totalSteps: number
  onNext: () => void
  onPrev: () => void
  onSkip: () => void
}

export function TutorialTooltip({
  step,
  targetElement,
  currentStepIndex,
  totalSteps,
  onNext,
  onPrev,
  onSkip,
}: TutorialTooltipProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState<{ top: number; left: number }>({
    top: 96,
    left: 16,
  })

  const calculatePosition = useCallback(() => {
    if (typeof window === 'undefined') return

    const vw = window.innerWidth
    const vh = window.innerHeight
    const tooltipWidth = Math.min(vw - 24, 390)
    const measuredHeight = cardRef.current?.offsetHeight || 250
    const margin = 14

    if (!targetElement) {
      setPosition({
        top: Math.max(12, Math.round((vh - measuredHeight) / 2)),
        left: Math.max(12, Math.round((vw - tooltipWidth) / 2)),
      })
      return
    }

    const rect = targetElement.getBoundingClientRect()
    const spaceBelow = vh - rect.bottom
    const spaceAbove = rect.top
    const spaceRight = vw - rect.right
    const spaceLeft = rect.left

    let placement: 'top' | 'bottom' | 'left' | 'right' = step.preferredPosition || 'bottom'

    if (placement === 'bottom' && spaceBelow < measuredHeight + margin) {
      placement =
        spaceAbove >= measuredHeight + margin
          ? 'top'
          : spaceRight >= tooltipWidth + margin
          ? 'right'
          : 'bottom'
    } else if (placement === 'top' && spaceAbove < measuredHeight + margin) {
      placement = spaceBelow >= measuredHeight + margin ? 'bottom' : 'top'
    }

    let top = 0
    let left = 0

    if (vw < 640) {
      left = Math.max(12, Math.round((vw - tooltipWidth) / 2))
      if (rect.bottom + measuredHeight + margin < vh) {
        top = rect.bottom + margin
      } else if (rect.top - measuredHeight - margin > 12) {
        top = rect.top - measuredHeight - margin
      } else {
        top = Math.max(12, vh - measuredHeight - 16)
      }
    } else {
      if (placement === 'bottom') {
        top = rect.bottom + margin
        left = rect.left + rect.width / 2 - tooltipWidth / 2
      } else if (placement === 'top') {
        top = rect.top - measuredHeight - margin
        left = rect.left + rect.width / 2 - tooltipWidth / 2
      } else if (placement === 'right') {
        top = rect.top + rect.height / 2 - measuredHeight / 2
        left = rect.right + margin
      } else {
        top = rect.top + rect.height / 2 - measuredHeight / 2
        left = rect.left - tooltipWidth - margin
      }

      left = Math.max(12, Math.min(vw - tooltipWidth - 12, left))
      top = Math.max(12, Math.min(vh - measuredHeight - 12, top))
    }

    setPosition({ top: Math.round(top), left: Math.round(left) })
  }, [targetElement, step.preferredPosition])

  useEffect(() => {
    calculatePosition()
    window.addEventListener('resize', calculatePosition, { passive: true })
    window.addEventListener('scroll', calculatePosition, { passive: true })
    return () => {
      window.removeEventListener('resize', calculatePosition)
      window.removeEventListener('scroll', calculatePosition)
    }
  }, [calculatePosition, currentStepIndex])

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby="tutorial-step-title"
      className="fixed z-[9999] w-[calc(100vw-24px)] max-w-[390px] max-h-[85dvh] overflow-y-auto rounded-xl border border-accent/40 bg-card p-5 shadow-2xl space-y-4 transition-all duration-200 ease-out backdrop-blur-md"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
    >
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-accent font-semibold flex items-center gap-1.5">
          <Sparkles size={11} aria-hidden="true" />
          {step.badgeText || `STEP ${currentStepIndex + 1} OF ${totalSteps}`}
        </span>

        <button
          type="button"
          onClick={onSkip}
          className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted/30"
          aria-label="Skip walkthrough"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-1.5">
        <h2 id="tutorial-step-title" className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
          {step.title}
        </h2>
        <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
      </div>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/70">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrev}
            disabled={currentStepIndex === 0}
            className="flex items-center gap-1 font-mono text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
          >
            <ChevronLeft size={13} aria-hidden="true" /> BACK
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="font-mono text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-1"
          >
            SKIP
          </button>
        </div>

        <span className="font-mono text-[10px] text-muted-foreground" aria-live="polite">
          {currentStepIndex + 1}/{totalSteps}
        </span>

        {currentStepIndex < totalSteps - 1 ? (
          <button
            type="button"
            onClick={onNext}
            className="btn-hover-lift flex items-center gap-1 rounded px-3 py-1.5 font-mono text-xs font-bold transition-all"
          >
            NEXT <ChevronRight size={13} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSkip}
            className="btn-hover-lift flex items-center gap-1 rounded px-3 py-1.5 font-mono text-xs font-bold transition-all"
          >
            FINISH <ShieldCheck size={13} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}
