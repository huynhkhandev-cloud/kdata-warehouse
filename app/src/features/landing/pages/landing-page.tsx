import '../landing.css'
import { KwExplore } from '../components/kw-explore.tsx'
import { KwFooter } from '../components/kw-sections.tsx'
import { KwHero } from '../components/kw-hero.tsx'
import { KwNav } from '../components/kw-nav.tsx'
import { KwWallpaper } from '../components/kw-wallpaper.tsx'
import { useLandingPrefs } from '../hooks/use-landing-prefs.ts'

export interface LandingPageProps {
  onLaunchWorkspace: () => void
  onLogin?: () => void
}

export function LandingPage({ onLaunchWorkspace, onLogin }: LandingPageProps) {
  const { theme, toggleTheme, locale, setLocale, copy } = useLandingPrefs()
  const login = onLogin ?? onLaunchWorkspace

  return (
    <div className={`kw-landing ${theme === 'dark' ? 'kw-dark' : ''}`}>
      <KwWallpaper />
      <KwNav
        copy={copy.nav}
        locale={locale}
        onLocaleChange={setLocale}
        theme={theme}
        onToggleTheme={toggleTheme}
        onLogin={login}
        onStart={onLaunchWorkspace}
      />
      <main className="relative z-10">
        <KwHero copy={copy.hero} onStart={onLaunchWorkspace} />
        <KwExplore copy={copy} onStart={onLaunchWorkspace} onLogin={login} />
        <KwFooter copy={copy.ecosystem} text={copy.footer} />
      </main>
    </div>
  )
}
