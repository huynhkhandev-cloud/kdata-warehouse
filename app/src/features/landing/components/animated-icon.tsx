import UseAnimations, {
  type Animation,
  type EventProps,
  type Interaction,
} from 'react-useanimations'
import activity from 'react-useanimations/lib/activity'
import alertCircle from 'react-useanimations/lib/alertCircle'
import alertTriangle from 'react-useanimations/lib/alertTriangle'
import arrowDown from 'react-useanimations/lib/arrowDown'
import arrowLeft from 'react-useanimations/lib/arrowLeft'
import arrowRight from 'react-useanimations/lib/arrowRight'
import arrowUp from 'react-useanimations/lib/arrowUp'
import arrowUpRight from 'react-useanimations/lib/arrowUpRight'
import atSign from 'react-useanimations/lib/atSign'
import barChart2 from 'react-useanimations/lib/barChart2'
import checkCircle from 'react-useanimations/lib/checkCircle'
import cpu from 'react-useanimations/lib/cpu'
import database from 'react-useanimations/lib/database'
import explore from 'react-useanimations/lib/explore'
import filter from 'react-useanimations/lib/filter'
import gitMerge from 'react-useanimations/lib/gitMerge'
import globe from 'react-useanimations/lib/globe'
import home from 'react-useanimations/lib/home'
import info from 'react-useanimations/lib/info'
import key from 'react-useanimations/lib/key'
import layers from 'react-useanimations/lib/layers'
import loading2 from 'react-useanimations/lib/loading2'
import lock from 'react-useanimations/lib/lock'
import logIn from 'react-useanimations/lib/logIn'
import logOut from 'react-useanimations/lib/logOut'
import mail from 'react-useanimations/lib/mail'
import menu2 from 'react-useanimations/lib/menu2'
import moon from 'react-useanimations/lib/moon'
import refresh from 'react-useanimations/lib/refresh'
import scrollDown from 'react-useanimations/lib/scrollDown'
import shield from 'react-useanimations/lib/shield'
import smile from 'react-useanimations/lib/smile'
import sun from 'react-useanimations/lib/sun'
import user from 'react-useanimations/lib/user'
import userCheck from 'react-useanimations/lib/userCheck'
import userPlus from 'react-useanimations/lib/userPlus'
import visibility from 'react-useanimations/lib/visibility'
import zap from 'react-useanimations/lib/zap'
import type { ReactElement } from 'react'

/** Curated catalog of official useanimations.com Lottie micro-icons. */
export const USE_ICON = {
  activity,
  alertCircle,
  alertTriangle,
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  arrowUpRight,
  atSign,
  barChart2,
  checkCircle,
  cpu,
  database,
  explore,
  filter,
  gitMerge,
  globe,
  home,
  info,
  key,
  layers,
  loading2,
  lock,
  logIn,
  logOut,
  mail,
  menu2,
  moon,
  refresh,
  scrollDown,
  shield,
  smile,
  sun,
  user,
  userCheck,
  userPlus,
  visibility,
  zap,
} as const

export type UseIconName = keyof typeof USE_ICON

export interface AnimatedIconProps {
  name: UseIconName
  size?: number
  strokeColor?: string
  fillColor?: string
  interaction?: Interaction
  active?: boolean
  speed?: number
  loop?: boolean
  autoplay?: boolean
  className?: string
  /** Optional custom render delegate so parent buttons can forward hover/click events to the icon. */
  renderWrapper?: (eventProps: EventProps, iconNode: ReactElement) => ReactElement
}

export function AnimatedIcon({
  name,
  size = 20,
  strokeColor = 'currentColor',
  fillColor,
  interaction,
  active,
  speed = 1.1,
  loop,
  autoplay,
  className,
  renderWrapper,
}: AnimatedIconProps) {
  const animation: Animation = USE_ICON[name]

  if (renderWrapper) {
    return (
      <UseAnimations
        animation={animation}
        size={size}
        strokeColor={strokeColor}
        fillColor={fillColor}
        interaction={interaction}
        active={active}
        speed={speed}
        loop={loop}
        autoplay={autoplay}
        render={(eventProps, animationProps) =>
          renderWrapper(
            eventProps,
            <span
              {...animationProps}
              aria-hidden="true"
              className={className}
              style={{ ...animationProps.style, display: 'inline-flex', flexShrink: 0 }}
            />,
          )
        }
      />
    )
  }

  return (
    <UseAnimations
      animation={animation}
      size={size}
      strokeColor={strokeColor}
      fillColor={fillColor}
      interaction={interaction}
      active={active}
      speed={speed}
      loop={loop}
      autoplay={autoplay}
      aria-hidden="true"
      className={className}
      style={{ display: 'inline-flex', flexShrink: 0 }}
    />
  )
}
