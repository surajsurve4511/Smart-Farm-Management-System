#!/usr/bin/env node

import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Load .env.local if present
dotenv.config({ path: path.resolve(__dirname, '../.env.local') })
dotenv.config({ path: path.resolve(__dirname, '../.env') })

console.log('🔍 Smart Farm OS - Production Environment Pre-Flight Verification')
console.log('================================================================')

let hasErrors = false
let warnings = []

// 1. Database Credentials
const hasDirectPg = process.env.PGHOST && process.env.PGUSER && process.env.PGDATABASE
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL)

if (hasDirectPg || hasDatabaseUrl) {
  const dbTarget = hasDatabaseUrl ? 'DATABASE_URL' : `${process.env.PGUSER}@${process.env.PGHOST}:${process.env.PGPORT || 5432}/${process.env.PGDATABASE}`
  console.log(`✅ Database configuration detected: ${dbTarget}`)
} else {
  console.error('❌ Critical: Database configuration missing! Specify DATABASE_URL or (PGHOST, PGUSER, PGDATABASE, PGPASSWORD).')
  hasErrors = true
}

// 2. Auth Signing Secret (AUTH_SECRET)
const authSecret = process.env.AUTH_SECRET || process.env.JWT_SECRET
if (!authSecret) {
  console.error('❌ Critical: AUTH_SECRET (or JWT_SECRET) environment variable is missing!')
  hasErrors = true
} else if (new TextEncoder().encode(authSecret).length < 32) {
  console.error(`❌ Critical: AUTH_SECRET must have at least 32 random bytes (current: ${new TextEncoder().encode(authSecret).length})!`)
  hasErrors = true
} else if (/^(your-|smart-farm-os-default)/.test(authSecret)) {
  console.error('❌ Critical: AUTH_SECRET cannot use an insecure default or example placeholder!')
  hasErrors = true
} else {
  console.log(`✅ AUTH_SECRET cryptographically configured (${new TextEncoder().encode(authSecret).length} bytes)`)
}

// 3. Node Environment
const nodeEnv = process.env.NODE_ENV || 'development'
console.log(`ℹ️  NODE_ENV: ${nodeEnv}`)

// 4. AI & Embeddings Service Check
const configuredEmbeddingProvider = process.env.EMBEDDING_PROVIDER?.trim().toLowerCase()
const embeddingProvider = configuredEmbeddingProvider || (process.env.VERCEL === '1' ? 'gemini' : 'ollama')
if (!['gemini', 'ollama'].includes(embeddingProvider)) {
  console.error('❌ Critical: EMBEDDING_PROVIDER must be "gemini" or "ollama".')
  hasErrors = true
}

if (process.env.GEMINI_API_KEY) {
  console.log('✅ Google Gemini API key configured')
} else {
  warnings.push('ℹ️  GEMINI_API_KEY is not set. Gemini chat, analysis, image descriptions, and embeddings are unavailable.')
}

if (embeddingProvider === 'ollama') {
  const ollamaHost = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'
  console.log(`ℹ️  Local embedding provider: Ollama (${ollamaHost})`)
} else {
  console.log('ℹ️  Embedding provider: Gemini')
}

// Print warnings
if (warnings.length > 0) {
  console.log('\nAdvisory Notes:')
  warnings.forEach(w => console.log(`  ${w}`))
}

console.log('================================================================')
if (hasErrors) {
  console.error('❌ Pre-flight environment check FAILED. Aborting startup.')
  process.exit(1)
} else {
  console.log('🎉 Pre-flight environment check PASSED. All critical variables present.')
  process.exit(0)
}
