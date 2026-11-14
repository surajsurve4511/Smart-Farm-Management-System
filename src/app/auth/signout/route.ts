import { NextResponse } from 'next/server'
import { clearAuthCookie } from '@/lib/auth'

export async function POST() {
  await clearAuthCookie()
  return new NextResponse(null, { status: 303, headers: { Location: '/login' } })
}

export async function GET() {
  await clearAuthCookie()
  return new NextResponse(null, { status: 303, headers: { Location: '/login' } })
}
