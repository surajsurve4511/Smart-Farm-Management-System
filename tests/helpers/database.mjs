/** Disposable local databases for feature and browser tests. Codex, 2026-10-27. */
import dotenv from 'dotenv'
import pg from 'pg'
import bcrypt from 'bcryptjs'
import { randomBytes } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
dotenv.config({ path: '.env.local', quiet: true })

export async function createTestDatabase(prefix) {
  const host = process.env.PGHOST || 'localhost'
  if (!['localhost', '127.0.0.1', '::1'].includes(host)) throw new Error('Tests require local PostgreSQL')
  if (!/^farm_[a-z]+_test$/.test(prefix)) throw new Error('Invalid test database prefix')
  const name = `${prefix}_${randomBytes(8).toString('hex')}`
  const config = { host, port: Number(process.env.PGPORT || 5432), user: process.env.PGUSER || 'postgres', password: process.env.PGPASSWORD || '' }
  const admin = new pg.Client({ ...config, database: 'postgres' })
  await admin.connect()
  try { await admin.query(`CREATE DATABASE "${name}"`) } catch (error) { await admin.end(); throw error }
  return {
    name, config,
    async cleanup() { try { await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`) } finally { await admin.end() } },
  }
}

export async function initializeTestDatabase(database, seedDemo = false) {
  const client = new pg.Client({ ...database.config, database: database.name })
  await client.connect()
  try {
    await client.query(await readFile(new URL('../../local_schema.sql', import.meta.url), 'utf8'))
    const migrationDir = new URL('../../scripts/migrations/', import.meta.url)
    for (const name of (await readdir(migrationDir)).filter(name => name.endsWith('.sql')).sort()) {
      await client.query(await readFile(new URL(name, migrationDir), 'utf8'))
    }
    await client.query(await readFile(new URL('../../scripts/migrations/002-adaptive-onboarding-schema.sql', import.meta.url), 'utf8'))
    await client.query(await readFile(new URL('../../scripts/migrations/003-production-features.sql', import.meta.url), 'utf8'))
    if (!seedDemo) return
    const password = await bcrypt.hash('password123', 10)
    const { rows: [user] } = await client.query("INSERT INTO users(email,password_hash,full_name,onboarding_completed,active_persona) VALUES('farmer@smartfarm.in',$1,'Test Farmer',true,'broadacre_crops') RETURNING id", [password])
    await client.query("INSERT INTO tenant_persona_settings(user_id, active_persona, operation_name, operation_scale, primary_focus, enabled_modules) VALUES($1, 'broadacre_crops', 'Test Estate', '10 - 5,000+ open-field acres', 'Cereals & Cash Crops', '[\"overview\",\"farms\",\"daily_log\",\"crop_guidance\",\"market\",\"yield\",\"schemes\",\"inventory\",\"ai_chat\",\"ai_video\",\"digital_twin\",\"nano_management\"]'::jsonb)", [user.id])
    await client.query("INSERT INTO farmer_profiles(id,full_name,state,district) VALUES($1,'Test Farmer','Maharashtra','Pune')", [user.id])
    const { rows: [farm] } = await client.query("INSERT INTO farms(farmer_id,name,total_area_acres) VALUES($1,'Test Estate',10) RETURNING id", [user.id])
    await client.query("INSERT INTO plots(farm_id,farmer_id,name,area_acres,current_crop,crop_stage) VALUES($1,$2,'Test Wheat Plot',2,'Wheat','vegetative')", [farm.id,user.id])
  } finally { await client.end() }
}
