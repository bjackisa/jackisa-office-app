const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

function randomToken(length: number) {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]).join('')
}

export function formatStudentNumber(token: string) {
  return `ST${token.slice(0, 6)}`
}

export function formatModuleCode(token: string) {
  return `M${token.slice(0, 7)}`
}

export function nextStudentNumber() {
  return formatStudentNumber(randomToken(6))
}

export function nextModuleCode() {
  return formatModuleCode(randomToken(7))
}
