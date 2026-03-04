import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encryption'
import { analyzeNovelWithZenMux } from '@/lib/ai-service/zenmux-client'
import { nanoid } from 'nanoid'

export async function POST(request: NextRequest) {
  let novelIdToUse: string | undefined
  try {
    const body = await request.json()
    const { sessionId, novelId, title, author, content } = body
    novelIdToUse = novelId

    if (!sessionId || !novelId || !title || !content) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Get user and API keys
    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: { apiKeys: true },
    })

    if (!user?.apiKeys) {
      return NextResponse.json(
        { error: 'API key not configured. Please set up your ZenMux API key.' },
        { status: 400 }
      )
    }

    // Decrypt ZenMux key
    const zenmuxKey = decrypt(
      user.apiKeys.zenmuxKeyEncrypted,
      user.apiKeys.zenmuxKeyIV
    )

    // Update novel status
    await prisma.novel.update({
      where: { id: novelId },
      data: { status: 'ANALYZING' },
    })

    // Analyze novel using ZenMux (GPT-5.2)
    const result = await analyzeNovelWithZenMux(zenmuxKey, title, author, content)

    // Update novel with analysis results
    await prisma.novel.update({
      where: { id: novelId },
      data: {
        summary: result.summary,
        genre: result.genre,
        themes: JSON.stringify(result.themes),
        status: 'CHARACTERS_EXTRACTED',
      },
    })

    // Create characters
    const characters = await Promise.all(
      result.characters.map((char) =>
        prisma.character.create({
          data: {
            id: nanoid(),
            novelId: novelId,
            name: char.name,
            role: char.role,
            description: char.description,
            physicalAppearance: JSON.stringify(char.physicalAppearance),
            clothing: char.clothing || null,
            accessories: char.accessories || null,
            status: 'EXTRACTED',
          },
        })
      )
    )

    return NextResponse.json({
      success: true,
      summary: result.summary,
      genre: result.genre,
      themes: result.themes,
      characters: characters.map((c) => ({
        id: c.id,
        name: c.name,
        role: c.role,
        description: c.description,
        physicalAppearance: JSON.parse(c.physicalAppearance as string || '{}'),
        clothing: c.clothing,
        accessories: c.accessories,
        status: c.status,
      })),
    })
  } catch (error) {
    console.error('Error analyzing novel:', error)

    // Update novel status to failed
    if (novelIdToUse) {
      await prisma.novel.update({
        where: { id: novelIdToUse },
        data: { status: 'FAILED' },
      }).catch(() => {})
    }

    return NextResponse.json(
      { error: 'Failed to analyze novel' },
      { status: 500 }
    )
  }
}