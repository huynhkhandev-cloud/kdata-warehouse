import { useTranslation } from 'react-i18next'
import { BrandMark } from './brand-mark.tsx'

/** Full-viewport splash: the KData mark inside a spinning cobalt ring. */
export function BrandLoader() {
  const { t } = useTranslation()
  return (
    <div className="brand-loader" role="status" aria-label={t('common.loading')}>
      <div className="brand-ring">
        <BrandMark size={44} />
      </div>
      <p className="caps m-0">{t('common.loading')}</p>
    </div>
  )
}
