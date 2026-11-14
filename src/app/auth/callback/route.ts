import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

export async function GET(request: Request) {
  const { origin } = new URL(request.url)
  const user = await getCurrentUser()
  if (user) {
    return NextResponse.redirect(`${origin}/dashboard`)
  }
  return NextResponse.redirect(`${origin}/login`)
}
