import { getAvatarStyle } from '@/utils/studentUi'

const COLOR_ALT: Record<string, string> = {
  '#f43f5e': '#fb923c',
  '#10b981': '#06b6d4',
  '#8b5cf6': '#ec4899',
  '#f59e0b': '#f43f5e',
  '#06b6d4': '#3b82f6',
}

export function getParentChildTheme(seed: string) {
  const { color } = getAvatarStyle(seed)
  return { color, colorAlt: COLOR_ALT[color] ?? color }
}
