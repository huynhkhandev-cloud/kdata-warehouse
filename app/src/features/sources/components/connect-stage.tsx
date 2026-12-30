import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ConnectorSpec } from '../types/source.types.ts'
import { AppIcon } from './app-icon.tsx'

interface ConnectStageProps {
  readonly connectors: readonly ConnectorSpec[]
  readonly onConnect: (connectorId: string) => void
}

/** Pick where the data lives in the dock; the stage pairs it with the warehouse. */
export function ConnectStage({ connectors, onConnect }: ConnectStageProps) {
  const { t } = useTranslation()
  const reduce = useReducedMotion()
  const [pickedId, setPickedId] = useState<string | null>(null)
  const picked = connectors.find((c) => c.id === pickedId) ?? connectors[0]

  if (!picked) return null

  const columns = t(`sources.gets.${picked.id}`, { defaultValue: '' }).split('|').filter(Boolean)
  const spring = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 320, damping: 26 }

  return (
    <section className="src-stage" aria-label={t('sources.addNew')}>
      <div className="src-stage-pair">
        <div className="src-stage-node">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={picked.id}
              initial={{ opacity: 0, scale: 0.6, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={spring}
            >
              <AppIcon id={picked.id} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="src-stage-beam" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="src-stage-node">
          <img src="/favicon.svg" alt="" className="src-stage-logo" />
        </div>
      </div>

      <motion.div
        key={picked.id}
        className="src-stage-copy"
        initial={reduce ? false : { opacity: 0, y: 10, filter: 'blur(8px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <h2>{picked.display_name}</h2>
        <p>{t(`sources.about.${picked.id}`, { defaultValue: picked.description })}</p>
        {columns.length > 0 ? (
          <ul className="src-stage-gets" aria-label={t('sources.youGet')}>
            {columns.map((column) => (
              <li key={column}>{column}</li>
            ))}
          </ul>
        ) : null}
        <button type="button" className="src-stage-go" onClick={() => onConnect(picked.id)}>
          {t('sources.connectTo', { name: picked.display_name })}
        </button>
      </motion.div>

      <div className="src-dock" role="group" aria-label={t('sources.addNewHint')}>
        {connectors.map((c) => (
          <button
            key={c.id}
            type="button"
            className="src-dock-item"
            aria-pressed={c.id === picked.id}
            onClick={() => setPickedId(c.id)}
          >
            <AppIcon id={c.id} />
            <span>{c.display_name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
