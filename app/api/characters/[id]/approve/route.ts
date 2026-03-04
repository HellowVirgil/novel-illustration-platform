import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Approve a character
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const character = await prisma.character.update({
      where: { id },
      data: { status: 'APPROVED' },
    })

    return NextResponse.json({ success: true, character })
  } catch (error) {
    console.error('Error approving character:', error)
    return NextResponse.json(
      { error: 'Failed to approve character' },
      { status: 500 }
    )
  }
}