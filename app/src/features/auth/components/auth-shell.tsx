import '../styles/auth-desk.css'
import { useMotionValue, useSpring } from 'motion/react'
import { type PointerEvent, type ReactNode, useRef } from 'react'
import { useSession } from '../../../app/providers/session-provider.tsx'
import { AuthStage, AuthTabs } from './auth-tabs-and-stage.tsx'
import { AuthDock, AuthMenuBar, AuthWallpaper, KDataMark } from './auth-wallpaper-and-chrome.tsx'
import { DeskClock, DeskNoteCard, Floating, PipelineSlaRing } from './desk-widgets.tsx'

/** KTask-inspired macOS Liquid Glass lock-screen desk: one viewport, never scrolling. */
export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: ReactNode
}) {
  const { status } = useSession()
  const signedIn = status === 'signed-in'
  const desk = useRef<HTMLDivElement>(null)
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const pointer = {
    x: useSpring(rawX, { stiffness: 60, damping: 20 }),
    y: useSpring(rawY, { stiffness: 60, damping: 20 }),
  }

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth === 0 || window.innerHeight === 0) return
    rawX.set(event.clientX / window.innerWidth - 0.5)
    rawY.set(event.clientY / window.innerHeight - 0.5)
  }

  return (
    <div
      ref={desk}
      onPointerMove={followPointer}
      className="kd-glass-scope kd-desk relative flex h-dvh flex-col overflow-hidden"
    >
      <AuthWallpaper />
      <AuthMenuBar signedIn={signedIn} />

      <main className="relative flex min-h-0 flex-1 items-center justify-center px-4 pt-[76px] pb-3 md:pb-[84px]">
        {/* Ambient lock-screen clock & draggable KData warehouse telemetry widgets on wide screens */}
        <div className="kd-desk-widget pointer-events-none absolute top-[6%] left-[4%] hidden lg:block">
          <DeskClock />
        </div>

        <Floating
          pointer={pointer}
          bounds={desk}
          depth={-46}
          tilt={-6}
          className="bottom-[8%] left-[7%]"
        >
          <PipelineSlaRing />
        </Floating>

        <Floating
          pointer={pointer}
          bounds={desk}
          depth={38}
          tilt={5}
          className="top-[10%] right-[5%]"
        >
          <DeskNoteCard id="lineage" />
        </Floating>

        <Floating
          pointer={pointer}
          bounds={desk}
          depth={70}
          tilt={-4}
          className="top-[42%] right-[2%]"
        >
          <DeskNoteCard id="quality" />
        </Floating>

        <Floating
          pointer={pointer}
          bounds={desk}
          depth={-30}
          tilt={6}
          className="right-[8%] bottom-[10%]"
        >
          <DeskNoteCard id="aiDraft" />
        </Floating>

        <section
          aria-labelledby="kd-auth-title"
          className="kd-lg kd-lg-strong kd-auth-panel relative z-10 flex max-h-full w-full max-w-[430px] flex-col rounded-[36px]"
        >
          <div className="kd-auth-scroll min-h-0 overflow-y-auto rounded-[36px]">
            <AuthTabs />
            <AuthStage>
              <div className="kd-auth-heading mt-6 flex items-center gap-4">
                <div className="kd-auth-avatar relative grid size-14 shrink-0 place-items-center">
                  <KDataMark size={38} />
                </div>
                <div className="min-w-0">
                  <h1
                    id="kd-auth-title"
                    className="m-0 text-2xl leading-tight font-extrabold tracking-tight text-[var(--kd-text)]"
                  >
                    {title}
                  </h1>
                  <p className="m-0 mt-0.5 text-xs leading-relaxed text-[var(--kd-text-muted)]">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="kd-auth-form mt-6">{children}</div>
            </AuthStage>
          </div>
        </section>
      </main>

      <AuthDock signedIn={signedIn} />
    </div>
  )
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <AuthLayout title={title} subtitle={subtitle}>
      {children}
      {footer ? (
        <p className="m-0 mt-4 text-center text-xs text-[var(--kd-text-muted)]">{footer}</p>
      ) : null}
    </AuthLayout>
  )
}
