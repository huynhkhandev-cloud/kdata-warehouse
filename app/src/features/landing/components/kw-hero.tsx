import { motion, useReducedMotion } from 'motion/react'
import { Fragment } from 'react'
import { Icon } from '../../../components/ui/icon.tsx'
import type { KwCopy } from '../i18n/kworks-copy.ts'
import { USE_ICON } from './animated-icon.tsx'
import { KwScene } from './kw-scene.tsx'

interface KwHeroProps {
  copy: KwCopy['hero']
  onStart: () => void
}

const EASE = [0.16, 1, 0.3, 1] as const

export function KwHero({ copy, onStart }: KwHeroProps) {
  const reduce = useReducedMotion()
  const words = copy.lines.flatMap((line, lineIndex) =>
    line.split(' ').map((word) => ({ word, lineIndex })),
  )

  return (
    <section
      id="top"
      className="mx-auto grid min-h-[100dvh] max-w-6xl items-center gap-6 px-5 pt-28 pb-16 sm:px-8 lg:grid-cols-[1.02fr_1fr] lg:pt-24"
    >
      <div>
        <motion.p
          className="kw-eyebrow"
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: EASE }}
        >
          {copy.eyebrow}
        </motion.p>

        <h1 className="mt-5 text-[clamp(2.6rem,7.2vw,5.4rem)] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance">
          {words.map(({ word, lineIndex }, index) => (
            <Fragment key={`${word}-${index}`}>
              <motion.span
                className={`inline-block ${lineIndex === 2 ? 'kw-ink' : ''}`}
                initial={reduce ? false : { opacity: 0, y: 40, filter: 'blur(14px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.08 * index }}
              >
                {word}
                {lineIndex < 2 &&
                index === words.findLastIndex((w) => w.lineIndex === lineIndex) ? (
                  <br />
                ) : null}
              </motion.span>{' '}
            </Fragment>
          ))}
        </h1>

        <motion.p
          className="mt-6 max-w-md text-base leading-relaxed text-pretty text-[var(--kw-muted)]"
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.55 }}
        >
          {copy.body}
        </motion.p>

        <motion.div
          className="kw-glass kw-glass-strong mt-8 flex max-w-md items-center justify-between gap-2 rounded-full p-1.5 pl-5"
          initial={reduce ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE, delay: 0.7 }}
        >
          <a
            href="#flow"
            className="text-sm font-semibold text-[var(--kw-muted)] hover:text-[var(--kw-text)]"
          >
            {copy.secondary}
          </a>
          <button type="button" onClick={onStart} className="kw-cta">
            {copy.primary}
            <Icon animation={USE_ICON.arrowRight} size={18} />
          </button>
        </motion.div>
      </div>

      <motion.div
        className="relative mx-auto w-full max-w-[640px]"
        initial={reduce ? false : { opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 1, ease: EASE, delay: 0.2 }}
      >
        <KwScene slab={copy.slab} signs={[copy.signA, copy.signB, copy.signC]} />
        <div className="kw-float kw-glass kw-glass-strong absolute right-[2%] bottom-[8%] w-52 rounded-3xl p-4 sm:w-60">
          <p className="text-[0.68rem] font-semibold tracking-wide text-[var(--kw-muted)] uppercase">
            {copy.chipLabel}
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight">350</p>
          <p className="mt-1 text-xs text-[var(--kw-muted)]">{copy.chipNote}</p>
        </div>
      </motion.div>
    </section>
  )
}
