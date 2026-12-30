import { motion, useReducedMotion } from 'motion/react'
import { ProductMark } from './product-mark.tsx'
import type { KwCopy } from '../i18n/kworks-copy.ts'

const KWORKS_URL = 'https://www.kwork.io.vn/'
const PRODUCT_URLS: Record<string, string> = {
  Ktask: 'https://tasks.kwork.io.vn',
  KConnect: 'https://connect.kwork.io.vn',
  KAuth: 'https://auth.kwork.io.vn',
  Kbog: 'https://blog.kwork.io.vn',
}

interface FooterProps {
  copy: KwCopy['ecosystem']
  text: string
}

/** Kworks footer: product pills, the name in outline, the ecosystem badge. */
export function KwFooter({ copy, text }: FooterProps) {
  const reduce = useReducedMotion()
  const pill =
    'kw-glass flex items-center gap-2.5 rounded-full py-1.5 pr-5 pl-1.5 text-sm font-bold transition-transform duration-300'

  return (
    <footer className="relative overflow-hidden px-4 pt-16 pb-10 text-center text-sm text-[var(--kw-muted)]">
      <nav aria-label={copy.eyebrow}>
        <ul className="flex flex-wrap justify-center gap-3">
          {copy.products.map((product) => {
            const href = PRODUCT_URLS[product.name]
            return (
              <li key={product.name}>
                {product.live && href ? (
                  <a href={href} className={`${pill} text-[var(--kw-text)] hover:-translate-y-0.5`}>
                    <ProductMark name={product.name} />
                    {product.name}
                  </a>
                ) : (
                  <span className={`${pill} opacity-60`}>
                    <ProductMark name={product.name} />
                    {product.name}
                    <span className="text-xs font-semibold">· {copy.soon}</span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </nav>

      <motion.p
        aria-hidden="true"
        initial={reduce ? false : { y: '40%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="kw-ghost-word mt-6 text-[24vw] leading-[1.05] font-extrabold"
      >
        KData
      </motion.p>

      <a
        href={KWORKS_URL}
        className="kw-glass kw-glass-strong inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold text-[var(--kw-text)]"
      >
        <img src={`${KWORKS_URL}kwork-mark.svg`} alt="" width={20} height={20} />
        {copy.eyebrow}
      </a>
      <p className="mt-4">{text}</p>
      <p className="mt-1">© 2026 Kworks</p>
    </footer>
  )
}
