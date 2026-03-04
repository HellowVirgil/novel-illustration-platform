import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * GET /api/images/[id]
 * 获取单个图片详情
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    const image = await prisma.image.findUnique({
      where: { id },
      include: { character: { include: { novel: true } } },
    })

    if (!image) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 })
    }

    return NextResponse.json(image)
  } catch (error) {
    console.error('Error fetching image:', error)
    return NextResponse.json(
      { error: 'Failed to fetch image' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/images/[id]
 * 更新图片信息（主要是描述备注）
 *
 * Body:
 * - description?: string
 * - isFavorite?: boolean
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const body = await request.json()
    const { description, isFavorite } = body

    const updateData: { description?: string; isFavorite?: boolean } = {}

    if (description !== undefined) {
      updateData.description = description
    }

    if (isFavorite !== undefined) {
      updateData.isFavorite = isFavorite
    }

    const image = await prisma.image.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(image)
  } catch (error) {
    console.error('Error updating image:', error)
    return NextResponse.json(
      { error: 'Failed to update image' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/images/[id]
 * 删除图片
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params

    // Check if image exists
    const image = await prisma.image.findUnique({
      where: { id },
      include: { character: true },
    })

    if (!image) {
      return NextResponse.json({ error: 'Image not found' }, { status: 404 })
    }

    // Delete image
    await prisma.image.delete({
      where: { id },
    })

    // Check if character has any remaining images
    const remainingImages = await prisma.image.count({
      where: { characterId: image.characterId },
    })

    // If no images left, update character status
    if (remainingImages === 0) {
      await prisma.character.update({
        where: { id: image.characterId },
        data: { status: 'APPROVED' },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting image:', error)
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    )
  }
}