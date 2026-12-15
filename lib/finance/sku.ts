const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function randomCode(length: number): string {
  const bytes = new Uint8Array(length)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

const CATEGORY_HINTS: Array<[RegExp, string]> = [
  [/domain/i, 'DOM'],
  [/hosting/i, 'HOS'],
  [/email/i, 'EMA'],
  [/ssl|certificate/i, 'SEC'],
  [/maintenance|license/i, 'MAI'],
  [/support/i, 'SUP'],
  [/backup|monitor|operations/i, 'OPE'],
  [/security/i, 'SEC'],
  [/web|mobile|app|development/i, 'DEV'],
]

export function generateSku(input: {
  companyName?: string | null
  category?: string | null
  name?: string | null
  kind?: 'product' | 'service' | null
}): string {
  const rawPrefix = (input.companyName || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
  const prefix = rawPrefix ? rawPrefix.padEnd(3, 'X') : 'SKU'

  const explicitCategory = (input.category || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
  const hintedCategory = CATEGORY_HINTS.find(([pattern]) => pattern.test(input.name || ''))?.[1]
  const category = explicitCategory || hintedCategory || (input.kind === 'product' ? 'PRD' : 'SVC')

  return `${prefix}-${category}-${randomCode(8)}`
}
