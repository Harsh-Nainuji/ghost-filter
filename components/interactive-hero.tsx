'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { ShieldCheck, Activity, Cpu } from 'lucide-react'

interface InteractiveHeroProps {
  totalChecks?: number
  savedJobsCount?: number
  avgQuality?: number | null
}

export function InteractiveHero({
  totalChecks = 0,
  savedJobsCount = 0,
  avgQuality = null,
}: InteractiveHeroProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [rotate, setRotate] = useState({ x: 0, y: 0 })
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50 })
  const [isHovered, setIsHovered] = useState(false)
  const animFrameRef = useRef<number | null>(null)

  const handlePointerMove = useCallback((clientX: number, clientY: number) => {
    if (!containerRef.current) return

    const rect = containerRef.current.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top

    const normX = (x / rect.width - 0.5) * 2
    const normY = (y / rect.height - 0.5) * 2

    const targetRotateX = -normY * 14
    const targetRotateY = normX * 14

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
    }

    animFrameRef.current = requestAnimationFrame(() => {
      setRotate({ x: targetRotateX, y: targetRotateY })
      setGlowPos({
        x: Math.max(0, Math.min(100, (x / rect.width) * 100)),
        y: Math.max(0, Math.min(100, (y / rect.height) * 100)),
      })
    })
  }, [])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    setIsHovered(true)
    handlePointerMove(e.clientX, e.clientY)
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      setIsHovered(true)
      handlePointerMove(e.touches[0].clientX, e.touches[0].clientY)
    }
  }

  const handlePointerLeave = () => {
    setIsHovered(false)
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
    }
    setRotate({ x: 0, y: 0 })
    setGlowPos({ x: 50, y: 50 })
  }

  useEffect(() => {
    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handlePointerLeave}
      onTouchMove={handleTouchMove}
      onTouchEnd={handlePointerLeave}
      className="relative w-full max-w-[380px] mx-auto select-none group flex flex-col items-center justify-center py-2"
      style={{ perspective: '1200px' }}
    >
      <div
        className="absolute w-56 h-56 rounded-full bg-accent/15 blur-3xl transition-opacity duration-500 opacity-60 group-hover:opacity-90 pointer-events-none z-0"
        style={{
          transform: `translate(${rotate.y * 1.4}px, ${rotate.x * 1.4}px)`,
        }}
      />

      <div
        className="relative z-10 w-full flex flex-col items-center justify-center transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) scale3d(${isHovered ? 1.03 : 1}, ${isHovered ? 1.03 : 1}, 1)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-0"
          style={{
            background: `radial-gradient(400px circle at ${glowPos.x}% ${glowPos.y}%, rgba(20, 184, 166, 0.16), transparent 55%)`,
          }}
        />

        <div
          className="relative w-48 h-48 sm:w-56 sm:h-56 transition-all duration-300 ease-out filter drop-shadow-[0_12px_28px_rgba(20,184,166,0.28)]"
          style={{ transform: 'translateZ(30px)' }}
        >
          <Image
            src="/hero.png"
            alt="GhostFilter diagnostic emblem"
            fill
            className="object-contain"
            priority
          />
        </div>

        <div
          className="relative z-20 -mt-2 flex flex-wrap items-center justify-center gap-2 font-mono text-[10px]"
          style={{ transform: 'translateZ(40px)' }}
        >
          <div className="flex items-center gap-1.5 rounded-full border border-accent/30 bg-card/85 backdrop-blur-md px-3 py-1 text-muted-foreground">
            <ShieldCheck size={11} className="text-accent" aria-hidden="true" />
            <span>
              LOCAL ENGINE: <strong className="text-foreground">READY</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/85 backdrop-blur-md px-3 py-1 text-muted-foreground">
            <Cpu size={11} className="text-accent" aria-hidden="true" />
            <span>
              SCANS: <strong className="text-foreground">{totalChecks.toLocaleString()}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-border/80 bg-card/85 backdrop-blur-md px-3 py-1 text-muted-foreground">
            <Activity size={11} className="text-accent" aria-hidden="true" />
            <span>
              {avgQuality !== null ? (
                <>
                  AVG QUALITY: <strong className="text-foreground">{avgQuality}/100</strong>
                </>
              ) : (
                <>
                  SAVED: <strong className="text-foreground">{savedJobsCount}</strong>
                </>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
