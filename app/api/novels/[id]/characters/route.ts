import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Get characters for a novel
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const characters = await prisma.character.findMany({
      where: { novelId: id },
      include: { images: true },
    })

    return NextResponse.json({
      characters: characters.map((c) => ({
        ...c,
        physicalAppearance: JSON.parse(c.physicalAppearance as string || '{}'),
      })),
    })
  } catch (error) {
    console.error('Error fetching characters:', error)
    return NextResponse.json({ characters: [] })
  }
}

// Create a new character for a novel (manual add)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: novelId } = await params
    const body = await request.json()

    const {
      name,
      role = 'supporting',
      description = '',
      physicalAppearance = {},
      clothing,
      accessories,
      imageStyle,
      status = 'APPROVED', // 手动添加的角色默认为已批准
    } = body

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: 'Character name is required' },
        { status: 400 }
      )
    }

    // Verify novel exists
    const novel = await prisma.novel.findUnique({
      where: { id: novelId },
    })

    if (!novel) {
      return NextResponse.json(
        { error: 'Novel not found' },
        { status: 404 }
      )
    }

    const character = await prisma.character.create({
      data: {
        novelId,
        name: name.trim(),
        role,
        description,
        physicalAppearance: JSON.stringify(physicalAppearance),
        clothing: clothing || null,
        accessories: accessories || null,
        imageStyle: imageStyle || null,
        status,
      },
    })

    return NextResponse.json({
      ...character,
      physicalAppearance: JSON.parse(character.physicalAppearance as string || '{}'),
    })
  } catch (error) {
    console.error('Error creating character:', error)
    return NextResponse.json(
      { error: 'Failed to create character' },
      { status: 500 }
    )
  }
}