export const tagSeparator = /[,，;；\t\r\n]/

export function tagValues(input: string | readonly string[]): string[] {
  const items = typeof input === 'string' ? input.split(tagSeparator) : input
  return [...new Set(items.map(item => item.trim()).filter(Boolean))]
}
