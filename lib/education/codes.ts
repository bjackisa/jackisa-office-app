const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const TOKEN_LENGTH = 8

function randomToken(length = TOKEN_LENGTH) {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

function formatCode(prefix: string, year: number, token: string) {
  return `${prefix}-${year}-${token.slice(0, 4)}-${token.slice(4, 8)}`
}

export function formatModuleCode(year: number, token: string) {
  return formatCode('MOD', year, token)
}

export function formatStudentNumber(year: number, token: string) {
  return formatCode('STU', year, token)
}

export function nextModuleCode(year = new Date().getFullYear()) {
  return formatModuleCode(year, randomToken())
}

export function nextStudentNumber(year = new Date().getFullYear()) {
  return formatStudentNumber(year, randomToken())
}
