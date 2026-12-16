import type { ComponentProps } from 'react'
import { Link, useLocation } from 'react-router'

type ProductLinkProps = Omit<ComponentProps<typeof Link>, 'to' | 'state'> & {
  productCode: string
}

export default function ProductLink({ productCode, ...props }: ProductLinkProps) {
  const location = useLocation()

  return (
    <Link
      {...props}
      to={'/product/' + encodeURIComponent(productCode)}
      state={{ backgroundLocation: location }}
    />
  )
}
