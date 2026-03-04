import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { nanoid } from 'nanoid'

// Create a new novel
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, title, author, summary, genre, themes } = body

    if (!sessionId || !title) {
      return NextResponse.json(
        { error: 'Session ID and title are required' },
        { status: 400 }
      )
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { sessionId },
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          id: nanoid(),
          sessionId,
        },
      })
    }

    // Create novel
    const novel = await prisma.novel.create({
      data: {
        id: nanoid(),
        userId: user.id,
        title,
        author: author || null,
        summary: summary || '',
        genre: genre || null,
        themes: JSON.stringify(themes || []),
        status: 'PENDING',
      },
    })

    return NextResponse.json({ novel })
  } catch (error) {
    console.error('Error creating novel:', error)
    return NextResponse.json(
      { error: 'Failed to create novel' },
      { status: 500 }
    )
  }
}

// Get all novels for a user
export async function GET(request: NextRequest) {
  try {
    const sessionId = request.headers.get('x-session-id')

    if (!sessionId) {
      return NextResponse.json({ novels: [] })
    }

    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: {
        novels: {
          include: {
            characters: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    return NextResponse.json({ novels: user?.novels || [] })
  } catch (error) {
    console.error('Error fetching novels:', error)
    return NextResponse.json({ novels: [] })
  }
}