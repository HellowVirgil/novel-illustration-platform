import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { nanoid } from 'nanoid'

// Create a collection
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, title, description, imageIds } = body

    if (!sessionId || !title || !imageIds?.length) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { sessionId },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const collection = await prisma.collection.create({
      data: {
        id: nanoid(),
        userId: user.id,
        title,
        description,
        items: {
          create: imageIds.map((imageId: string, index: number) => ({
            id: nanoid(),
            imageId,
            displayOrder: index,
          })),
        },
      },
      include: {
        items: {
          include: {
            image: {
              include: {
                character: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({ collection })
  } catch (error) {
    console.error('Error creating collection:', error)
    return NextResponse.json(
      { error: 'Failed to create collection' },
      { status: 500 }
    )
  }
}

// Get user's collections
export async function GET(request: NextRequest) {
  try {
    const sessionId = request.headers.get('x-session-id')

    if (!sessionId) {
      return NextResponse.json({ collections: [] })
    }

    const user = await prisma.user.findUnique({
      where: { sessionId },
      include: {
        collections: {
          include: {
            items: {
              include: {
                image: {
                  include: {
                    character: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    return NextResponse.json({ collections: user?.collections || [] })
  } catch (error) {
    console.error('Error fetching collections:', error)
    return NextResponse.json({ collections: [] })
  }
}