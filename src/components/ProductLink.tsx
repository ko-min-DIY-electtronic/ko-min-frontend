import type { ComponentProps } from 'react'
import { useLocation } from 'react-router'
import Link from './StoreLink'
import { rememberProductLink } from '../utils/productReturn'

type ProductLinkProps = Omit<ComponentProps<typeof Link>, 'to' | 'state'> & {
  productCode: string
}

export default function ProductLink({ productCode, onClick, ...props }: ProductLinkProps) {
  const location = useLocation()

  return (
    <Link
      {...props}
      to={'/product/' + encodeURIComponent(productCode)}
      data-product-link=""
      state={{ fromProductList: true }}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey
          || event.shiftKey || event.altKey || (props.target && props.target !== '_self')) return
        rememberProductLink(location.key, event.currentTarget)
      }}
    />
  )
}
