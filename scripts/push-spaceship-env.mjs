#!/usr/bin/env node
// Pushes the Spaceship credentials from .env.local to a Vercel project.
// Usage:
//   VERCEL_TOKEN=... VERCEL_PROJECT_ID=prj_... [VERCEL_TEAM_ID=team_...] node scripts/push-spaceship-env.mjs

import { readFileSync } from 'node:fs'

const token = process.env.VERCEL_TOKEN
const projectId = process.env.VERCEL_PROJECT_ID
const teamId = process.env.VERCEL_TEAM_ID

if (!token || !projectId) {
  console.error('Set VERCEL_TOKEN and VERCEL_PROJECT_ID first.')
  process.exit(1)
}

const local = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((line) => line.includes('=') && !line.trim().startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    })
)

const wanted = {
  SPACESHIP_API_KEY: local.SPACESHIP_API_KEY,
  SPACESHIP_API_SECRET: local.SPACESHIP_API_SECRET,
  SPACESHIP_API_BASE: local.SPACESHIP_API_BASE || 'https://spaceship.dev/api/v1',
  HOSTINGER_API_TOKEN: local.HOSTINGER_API_TOKEN,
}

for (const [key, value] of Object.entries(wanted)) {
  if (!value) {
    console.error(`Missing ${key} in .env.local`)
    process.exit(1)
  }
}

const call = async (method, path, body) => {
  const url = `https://api.vercel.com${path}${path.includes('?') ? '&' : '?'}${teamId ? `teamId=${teamId}` : ''}`
  const response = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${payload.error?.message || ''}`)
  return payload
}

const { envs = [] } = await call('GET', `/v9/projects/${projectId}/env`)
const existing = new Map(envs.map((item) => [item.key, item.id]))

for (const [key, value] of Object.entries(wanted)) {
  if (existing.has(key)) {
    await call('PATCH', `/v9/projects/${projectId}/env/${existing.get(key)}`, { value })
    console.log(`updated ${key}`)
  } else {
    await call('POST', `/v10/projects/${projectId}/env`, {
      key,
      value,
      type: 'encrypted',
      target: ['production', 'preview', 'development'],
    })
    console.log(`created ${key}`)
  }
}
