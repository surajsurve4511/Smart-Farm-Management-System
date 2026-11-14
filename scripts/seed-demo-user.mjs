import dotenv from 'dotenv'
import bcrypt from 'bcryptjs'
import pg from 'pg'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../.env.local') })

const {
  PGHOST = 'localhost',
  PGPORT = 5432,
  PGUSER = 'postgres',
  PGPASSWORD = '',
  PGDATABASE = 'smart_farm_db',
} = process.env

const client = new pg.Client({
  host: PGHOST,
  port: Number(PGPORT),
  user: PGUSER,
  password: PGPASSWORD,
  database: PGDATABASE,
})

async function seed() {
  console.log('🌱 Seeding demo farmer account and sample data...')
  await client.connect()

  const email = 'farmer@smartfarm.in'
  const rawPassword = 'password123'
  const fullName = 'Rajesh Patil'

  // Hash password
  const salt = await bcrypt.genSalt(10)
  const passwordHash = await bcrypt.hash(rawPassword, salt)

  // 1. Create or get user
  let userRes = await client.query('SELECT id FROM public.users WHERE email = $1', [email])
  let userId
  if (userRes.rowCount === 0) {
    const insertRes = await client.query(
      `INSERT INTO public.users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, 'farmer')
       RETURNING id`,
      [email, passwordHash, fullName]
    )
    userId = insertRes.rows[0].id
    console.log(`✅ Created demo user: ${email} (ID: ${userId})`)
  } else {
    userId = userRes.rows[0].id
    // Update password hash to ensure it matches
    await client.query('UPDATE public.users SET password_hash = $1 WHERE id = $2', [passwordHash, userId])
    console.log(`ℹ️  User ${email} already exists, updated password.`)
  }

  // 2. Farmer Profile
  await client.query(
    `INSERT INTO public.farmer_profiles (id, full_name, phone, village, district, state, land_holding_acres, farming_type)
     VALUES ($1, $2, '9876543210', 'Baramati', 'Pune', 'Maharashtra', 15.5, 'mixed')
     ON CONFLICT (id) DO UPDATE
     SET full_name = EXCLUDED.full_name, district = EXCLUDED.district, state = EXCLUDED.state`,
    [userId, fullName]
  )
  console.log('✅ Upserted farmer profile for Rajesh Patil.')

  // 3. Sample Farms & Plots
  const farmCheck = await client.query('SELECT id FROM public.farms WHERE farmer_id = $1', [userId])
  let farmId
  if (farmCheck.rowCount === 0) {
    const farmRes = await client.query(
      `INSERT INTO public.farms (farmer_id, name, total_area_acres, soil_type, water_source, location_lat, location_lng)
       VALUES ($1, 'Sahyadri Agro Estate', 15.5, 'Black (Regur)', 'Drip Irrigation', 18.5204, 73.8567)
       RETURNING id`,
      [userId]
    )
    farmId = farmRes.rows[0].id
    console.log('✅ Created sample farm: Sahyadri Agro Estate.')

    // Add Plots
    await client.query(
      `INSERT INTO public.plots (farm_id, farmer_id, name, area_acres, current_crop, crop_stage, sowing_date)
       VALUES 
       ($1, $2, 'Sector Alpha - Wheat Field', 6.0, 'Wheat', 'vegetative', '2026-09-15'),
       ($1, $2, 'Sector Beta - Tomato Green', 4.5, 'Tomato', 'flowering', '2026-08-20'),
       ($1, $2, 'Sector Gamma - Onion Ridge', 3.0, 'Onion', 'germination', '2026-10-01'),
       ($1, $2, 'Sector Delta - Fallow Soil', 2.0, NULL, 'fallow', NULL)`,
      [farmId, userId]
    )
    console.log('✅ Created 4 active farm plots.')
  }

  // 4. Sample Livestock
  const liveCheck = await client.query('SELECT id FROM public.livestock WHERE farmer_id = $1', [userId])
  if (liveCheck.rowCount === 0) {
    await client.query(
      `INSERT INTO public.livestock (farmer_id, animal_type, breed, count, age_months, health_status, purchase_price, current_market_rate, milk_yield_liters_per_day, notes)
       VALUES 
       ($1, 'Cow', 'Gir / Desi', 6, 36, 'healthy', 55000, 65000, 14.5, 'Vaccinated against FMD. High A2 milk yield.'),
       ($1, 'Buffalo', 'Murrah', 4, 42, 'healthy', 70000, 80000, 18.0, 'Excellent fat content in milk.'),
       ($1, 'Goat', 'Osmanabadi', 12, 18, 'healthy', 8000, 9500, 0, 'Hardy local breed for mixed farm rotation.')`,
      [userId]
    )
    console.log('✅ Created sample livestock assets.')
  }

  // 5. Sample Inventory
  const invCheck = await client.query('SELECT id FROM public.inventory WHERE farmer_id = $1', [userId])
  if (invCheck.rowCount === 0) {
    await client.query(
      `INSERT INTO public.inventory (farmer_id, item_type, item_name, quantity, unit, purchase_price, storage_location, expiry_date)
       VALUES 
       ($1, 'Fertilizer', 'Nano-Urea Liquid (500ml bottles)', 45, 'bottles', 225, 'Storage Shed B', '2027-06-30'),
       ($1, 'Seed', 'HD-2967 High-Yield Wheat Seeds', 12, 'bags (40kg)', 1400, 'Dry Seed Vault', '2027-03-15'),
       ($1, 'Bio-Pesticide', 'Neem Oil Organic Concentrate', 20, 'liters', 380, 'Chemical Cabinet', '2027-11-01')`,
      [userId]
    )
    console.log('✅ Created sample farm inventory.')
  }

  await client.end()
  console.log('\n🎉 Demo credentials ready:')
  console.log('   Email:    farmer@smartfarm.in')
  console.log('   Password: password123')
}

seed().catch(err => {
  console.error('Error seeding demo user:', err)
  process.exit(1)
})
