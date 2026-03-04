import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { nanoid } from 'nanoid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { collectionId } = body

    if (!collectionId) {
      return NextResponse.json(
        { error: 'Collection ID is required' },
        { status: 400 }
      )
    }

    // Generate share token
    const shareToken = nanoid(12)

    // Update collection with share token
    const collection = await prisma.collection.update({
      where: { id: collectionId },
      data: {
        shareToken,
        isPublic: true,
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

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/share/${shareToken}`

    return NextResponse.json({
      success: true,
      shareToken,
      shareUrl,
    })
  } catch (error) {
    console.error('Error creating share link:', error)
    return NextResponse.json(
      { error: 'Failed to create share link' },
      { status: 500 }
    )
  }
}