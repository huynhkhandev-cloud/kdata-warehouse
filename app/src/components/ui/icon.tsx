import UseAnimations from 'react-useanimations'
import type { ComponentProps } from 'react'

type Animation = ComponentProps<typeof UseAnimations>['animation']

/** Animated icon from useanimations.com; inherits the current text colour. */
export function Icon({
  animation,
  size = 20,
  ...rest
}: { animation: Animation; size?: number } & Omit<
  ComponentProps<typeof UseAnimations>,
  'animation' | 'size'
>) {
  return <UseAnimations animation={animation} size={size} strokeColor="currentColor" {...rest} />
}
