import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenAI } from '@google/genai'
import { getCurrentUser } from '@/lib/auth'
import { consumeImageBudget } from '@/lib/rate-limit'
import { ImageRequestError, readImageRequest } from '@/lib/image-request'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Sign in to analyze an image' }, { status: 401 })
    if (!consumeImageBudget(user.id)) return NextResponse.json({ error: 'Please wait before analyzing another image' }, { status: 429, headers: { 'Retry-After': '60' } })
    const image = await readImageRequest(request)

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ error: 'Image analysis is temporarily unavailable' }, { status: 503 })

    const ai = new GoogleGenAI({ apiKey })

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [{
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: image,
            },
          },
          {
            text: 'Analyze this agricultural image. Identify: 1) Crop type and growth stage, 2) Any visible diseases, pests, or nutrient deficiencies, 3) Overall crop health (1-10), 4) Recommended immediate actions. Be concise — 3-4 sentences max.',
          },
        ],
      }],
      config: {
        systemInstruction: 'You are an expert agricultural pathologist. Analyze crop images for Indian farmers. Be practical and suggest treatments available in India. If the image does not show crops, say so briefly.',
      },
    })

    return NextResponse.json({ analysis: response.text || 'Unable to analyze frame.' })
  } catch (error) {
    if (error instanceof ImageRequestError) return NextResponse.json({ error: error.message }, { status: error.status })
    return NextResponse.json({ error: 'Image analysis failed. Please try again.' }, { status: 500 })
  }
}
