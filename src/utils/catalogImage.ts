const imageWidths = [320, 640, 960, 1280]
const unsplashOrigin = 'https://images.unsplash.com/'

export function getCatalogImageSources(src: string) {
  if (!src.startsWith(unsplashOrigin)) return { src }

  const url = new URL(src)
  for (const parameter of ['w', 'q', 'auto', 'fit', 'dpr']) {
    url.searchParams.delete(parameter)
  }
  url.searchParams.set('auto', 'format')
  url.searchParams.set('fit', 'max')
  url.searchParams.set('q', '75')

  function atWidth(width: number) {
    url.searchParams.set('w', String(width))
    return url.href
  }

  return {
    src: atWidth(640),
    srcSet: imageWidths.map((width) => atWidth(width) + ' ' + width + 'w').join(', '),
  }
}
