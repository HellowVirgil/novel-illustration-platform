import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const novel = await prisma.novel.findUnique({
      where: { id },
      include: {
        characters: {
          include: {
            images: true,
          },
        },
      },
    })

    if (!novel) {
      return NextResponse.json({ error: 'Novel not found' }, { status: 404 })
    }

    return NextResponse.json({
      novel: {
        ...novel,
        themes: JSON.parse(novel.themes || '[]'),
        characters: novel.characters.map((c) => ({
          ...c,
          physicalAppearance: JSON.parse(c.physicalAppearance as string || '{}'),
        })),
      },
    })
  } catch (error) {
    console.error('Error fetching novel:', error)
    return NextResponse.json(
      { error: 'Failed to fetch novel' },
      { status: 500 }
    )
  }
}