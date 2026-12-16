import { useEffect } from 'react'

export const storeName = 'Komin DIY Electronic'

interface PageHeadingProps {
  title: string
  documentTitle?: string
  className?: string
}

export default function PageHeading({
  title,
  documentTitle = title + ' | ' + storeName,
  className,
}: PageHeadingProps) {
  useEffect(() => {
    document.title = documentTitle
  }, [documentTitle])

  return <h1 className={className}>{title}</h1>
}
