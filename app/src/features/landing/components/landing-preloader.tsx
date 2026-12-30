import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { LandingDictionary } from '../i18n/landing-copy.ts'
import { AnimatedIcon } from './animated-icon.tsx'

export interface LandingPreloaderProps {
  copy: LandingDictionary['preloader']
  durationMs?: number
  skip?: boolean
  onReady?: () => void
}

export function LandingPreloader({
  copy,
  durationMs = 1350,
  skip = false,
  onReady,
}: LandingPreloaderProps) {
  const prefersReducedMotion = useReducedMotion()
  const [progress, setProgress] = useState(skip ? 100 : 0)
  const [visible, setVisible] = useState(!skip)

  useEffect(() => {
    if (skip) {
      onReady?.()
      return
    }

    const effectiveDuration = prefersReducedMotion ? 150 : durationMs
    let frameId = 0
    let doneTimeout: ReturnType<typeof setTimeout> | undefined
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      const raw = Math.min(1, elapsed / effectiveDuration)
      const eased = 1 - Math.pow(1 - raw, 3)
      const pct = Math.min(100, Math.round(eased * 100))
      setProgress(pct)

      if (raw < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        doneTimeout = setTimeout(
          () => {
            setVisible(false)
            onReady?.()
          },
          prefersReducedMotion ? 35 : 170,
        )
      }
    }

    frameId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frameId)
      if (doneTimeout) clearTimeout(doneTimeout)
    }
  }, [durationMs, onReady, prefersReducedMotion, skip])

  const stageIndex = progress < 30 ? 0 : progress < 66 ? 1 : progress < 95 ? 2 : 3

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="kdata-preloader"
          role="status"
          aria-live="polite"
          aria-label={copy.ariaLabel}
          data-testid="landing-preloader"
          initial={{ opacity: 1, y: 0 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0, transition: { duration: 0.2 } }
              : {
                  y: '-100%',
                  opacity: 0.98,
                  transition: { duration: 0.76, ease: [0.32, 0.72, 0, 1] },
                }
          }
          className="kd-hero-stage fixed inset-0 z-50 flex flex-col items-center justify-center rounded-none border-0 px-6"
        >
          <div className="relative flex flex-col items-center gap-7">
            {/* Double-Bezel Crystal Loader Core with UseAnimations loading2 */}
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.86, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.32, 0.72, 0, 1] }}
              className="kd-bezel-shell rounded-full p-1.5"
            >
              <div className="kd-bezel-core relative grid h-20 w-20 place-items-center rounded-full text-[var(--kd-accent)]">
                <AnimatedIcon
                  name="loading2"
                  size={34}
                  strokeColor="var(--kd-accent)"
                  loop
                  autoplay
                />
              </div>
            </motion.div>

            {/* Monumental Editorial Wordmark */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, letterSpacing: '0.32em' }}
              animate={{ opacity: 1, letterSpacing: '0.2em' }}
              transition={{ duration: 0.65, ease: [0.32, 0.72, 0, 1] }}
              style={{ fontFamily: 'var(--font-editorial)' }}
              className="text-4xl font-light tracking-[0.2em] text-white select-none sm:text-5xl"
            >
              KDATA
            </motion.div>

            {/* Hairline Progress Beam + Stage Label */}
            <div className="flex w-64 flex-col items-center gap-2.5 sm:w-80">
              <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/30">
                <div
                  className="h-full origin-left rounded-full bg-white transition-transform duration-75 ease-out"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
              <div className="flex w-full items-center justify-between text-xs font-medium text-white/90">
                <span>{copy.stages[stageIndex]}</span>
                <span className="tabular-nums">{String(progress).padStart(2, '0')}%</span>
              </div>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
