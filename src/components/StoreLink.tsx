import { type Ref } from 'react'
import { Link, type LinkProps } from 'react-router'
import { shouldCrossfadePage } from '../utils/shouldCrossfadePage'

export default function StoreLink({ ref, ...props }: LinkProps & { ref?: Ref<HTMLAnchorElement> }) {
  return <Link ref={ref} viewTransition={shouldCrossfadePage()} {...props} />
}
