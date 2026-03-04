import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const sessionId = request.headers.get('x-session-id')

    if (!sessionId) {
      return NextResponse.json({ hasApiKey: false })
    }

    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: { apiKeys: true },
    })

    return NextResponse.json({
      hasApiKey: !!user?.apiKeys,
      provider: user?.apiKeys?.imageApiProvider || 'gemini-3.1-flash',
    })
  } catch (error) {
    console.error('Error checking API key status:', error)
    return NextResponse.json({ hasApiKey: false })
  }
}