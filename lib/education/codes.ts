const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const STUDENT_FIRST_ALPHABET = ALPHABET.replace('U', '')

function randomToken(length: number, alphabet = ALPHABET) {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('')
}

export function formatStudentNumber(token: string) {
  return `ST${token.slice(0, 6)}`
}

export function formatModuleCode(token: string) {
  return `M${token.slice(0, 7)}`
}

export function nextStudentNumber() {
  return formatStudentNumber(randomToken(1, STUDENT_FIRST_ALPHABET) + randomToken(5))
}

export function nextModuleCode() {
  return formatModuleCode(randomToken(7))
}
