import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

    const collection = await prisma.collection.findUnique({
      where: { shareToken: token },
      include: {
        items: {
          include: {
            image: {
              include: {
                character: true,
              },
            },
          },
          orderBy: { displayOrder: 'asc' },
        },
      },
    })

    if (!collection || !collection.isPublic) {
      return NextResponse.json(
        { error: 'Collection not found' },
        { status: 404 }
      )
    }

    // Increment view count
    await prisma.collection.update({
      where: { id: collection.id },
      data: { viewCount: { increment: 1 } },
    })

    return NextResponse.json({
      title: collection.title,
      description: collection.description,
      images: collection.items.map((item) => ({
        url: item.image.url,
        thumbnailUrl: item.image.thumbnailUrl,
        caption: item.customCaption,
        characterName: item.image.character.name,
      })),
      viewCount: collection.viewCount + 1,
    })
  } catch (error) {
    console.error('Error fetching shared collection:', error)
    return NextResponse.json(
      { error: 'Failed to fetch collection' },
      { status: 500 }
    )
  }
}