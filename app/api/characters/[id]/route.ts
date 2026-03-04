import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/characters/[id]
 * 获取单个角色详情（包含图片）
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const character = await prisma.character.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: { createdAt: 'desc' },
        },
        novel: true,
      },
    })

    if (!character) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    return NextResponse.json({
      ...character,
      physicalAppearance: JSON.parse(character.physicalAppearance as string || '{}'),
    })
  } catch (error) {
    console.error('Error fetching character:', error)
    return NextResponse.json(
      { error: 'Failed to fetch character' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/characters/[id]
 * 更新角色信息
 *
 * Body:
 * - name, role, description, physicalAppearance, clothing, accessories, imageStyle
 * - resetConsistency?: boolean // 是否重置一致性种子（编辑后重新生成时建立新的一致性）
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const {
      name,
      role,
      description,
      physicalAppearance,
      clothing,
      accessories,
      imageStyle,
      resetConsistency = false, // 是否重置一致性种子
    } = body

    const updateData: Record<string, unknown> = {
      name,
      role,
      description,
      physicalAppearance: JSON.stringify(physicalAppearance),
      clothing,
      accessories,
      imageStyle,
      status: 'EDITED',
    }

    // 如果需要重置一致性，清除种子
    if (resetConsistency) {
      updateData.consistencySeed = null
    }

    const character = await prisma.character.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json({
      ...character,
      physicalAppearance: JSON.parse(character.physicalAppearance as string || '{}'),
    })
  } catch (error) {
    console.error('Error updating character:', error)
    return NextResponse.json(
      { error: 'Failed to update character' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/characters/[id]
 * 删除角色（同时删除关联的图片）
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Prisma 会自动级联删除关联的图片（如果 schema 配置正确）
    // 但我们先手动删除图片以确保清理干净
    await prisma.image.deleteMany({
      where: { characterId: id },
    })

    await prisma.character.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting character:', error)
    return NextResponse.json(
      { error: 'Failed to delete character' },
      { status: 500 }
    )
  }
}