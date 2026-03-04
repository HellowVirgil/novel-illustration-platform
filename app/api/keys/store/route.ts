import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { encrypt } from '@/lib/encryption'
import { validateZenMuxKey } from '@/lib/ai-service/zenmux-client'
import { nanoid } from 'nanoid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, zenmuxKey, imageApiProvider } = body

    if (!sessionId || !zenmuxKey) {
      return NextResponse.json(
        { error: 'Session ID and ZenMux API key are required' },
        { status: 400 }
      )
    }

    // Validate ZenMux key
    const isValid = await validateZenMuxKey(zenmuxKey)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid ZenMux API key' },
        { status: 400 }
      )
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { sessionId },
    })

    if (!user) {
      user = await prisma.user.create({
        data: { sessionId, id: nanoid() },
      })
    }

    // Encrypt API key
    const zenmuxEncrypted = encrypt(zenmuxKey)

    // Update or create API key record
    await prisma.apiKey.upsert({
      where: { userId: user.id },
      update: {
        zenmuxKeyEncrypted: zenmuxEncrypted.encrypted,
        zenmuxKeyIV: zenmuxEncrypted.iv,
        imageApiProvider: imageApiProvider || 'gemini-3.1-flash',
      },
      create: {
        id: nanoid(),
        userId: user.id,
        zenmuxKeyEncrypted: zenmuxEncrypted.encrypted,
        zenmuxKeyIV: zenmuxEncrypted.iv,
        imageApiProvider: imageApiProvider || 'gemini-3.1-flash',
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error storing API keys:', error)
    return NextResponse.json(
      { error: 'Failed to store API keys' },
      { status: 500 }
    )
  }
}