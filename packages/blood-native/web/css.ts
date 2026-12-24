type Props = Record<string, any>

const PLAIN = new Set([
  'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight', 'gap', 'rowGap', 'columnGap',
  'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'top', 'right', 'bottom', 'left', 'zIndex', 'opacity', 'aspectRatio', 'flexGrow', 'flexShrink', 'flexBasis',
  'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius',
  'borderWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
  'fontSize', 'letterSpacing', 'lineHeight', 'fontWeight', 'fontStyle', 'textDecorationLine', 'textAlign',
  'flexDirection', 'flexWrap', 'alignItems', 'alignSelf', 'justifyContent', 'position', 'display', 'overflow',
])

const BARE = new Set(['zIndex', 'opacity', 'aspectRatio', 'flexGrow', 'flexShrink', 'fontWeight'])

const FONTS: Record<string, string> = {
  'ui-rounded': 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
  'ui-monospace': 'ui-monospace, "SF Mono", Menlo, monospace',
  'ui-serif': 'ui-serif, "New York", Georgia, serif',
  SystemCondensed: '"SF Pro", system-ui, sans-serif',
}

export function color(argb: number): string {
  const bits = argb >>> 0
  const alpha = (bits >>> 24) / 255
  return `rgba(${(bits >>> 16) & 255},${(bits >>> 8) & 255},${bits & 255},${Math.round(alpha * 1000) / 1000})`
}

const size = (value: number | string): string => (typeof value === 'number' ? `${value}px` : value)

export function css(props: Props, text: boolean): Props {
  const out: Props = {}
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined) continue
    if (PLAIN.has(key)) {
      out[key] = BARE.has(key) || typeof value === 'string' ? String(value) : `${value}px`
      continue
    }
    switch (key) {
      case 'flex':
        out.flexGrow = String(value)
        out.flexShrink = '1'
        out.flexBasis = '0%'
        break
      case 'paddingHorizontal':
        out.paddingLeft ??= size(value)
        out.paddingRight ??= size(value)
        break
      case 'paddingVertical':
        out.paddingTop ??= size(value)
        out.paddingBottom ??= size(value)
        break
      case 'marginHorizontal':
        out.marginLeft ??= size(value)
        out.marginRight ??= size(value)
        break
      case 'marginVertical':
        out.marginTop ??= size(value)
        out.marginBottom ??= size(value)
        break
      case 'color':
      case 'backgroundColor':
      case 'borderColor':
        out[key] = color(value)
        break
      case 'fontFamily':
        out.fontFamily = FONTS[value] ?? value
        if (value === 'SystemCondensed') out.fontStretch = '75%'
        break
      case 'fontVariant':
        out.fontVariantNumeric = value.join(' ')
        break
      case 'transform':
        out.transform = value
          .map((step: Props) => {
            const [name, amount] = Object.entries(step)[0]
            return `${name}(${typeof amount === 'number' && name.startsWith('translate') ? `${amount}px` : amount})`
          })
          .join(' ')
        break
      case 'boxShadow':
        out.boxShadow = value
          .map((s: Props) => `${s.offsetX}px ${s.offsetY}px ${s.blurRadius}px ${s.spreadDistance}px ${color(s.color)}`)
          .join(', ')
        break
      case 'experimental_backgroundImage':
        out.backgroundImage = value
          .map((g: Props) => `linear-gradient(${g.direction.value}deg, ${g.colorStops.map((s: Props) => color(s.color)).join(', ')})`)
          .join(', ')
        break
      case 'numberOfLines':
        if (text) {
          out.display = '-webkit-box'
          out.webkitLineClamp = String(value)
          out.webkitBoxOrient = 'vertical'
          out.overflow = 'hidden'
        }
        break
    }
  }
  return out
}
