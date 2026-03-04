import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { decrypt } from '@/lib/encryption'
import { createImageGenerator } from '@/lib/image-generation/factory'
import {
  constructImagePrompt,
  constructConsistentImagePrompt,
  generateConsistencySeed,
} from '@/lib/ai-service/prompt-builder'
import type { ImageStyle, ImageProvider } from '@/types'
import { nanoid } from 'nanoid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sessionId, characterId, style = 'realistic' as ImageStyle, additionalDescription } = body

    if (!sessionId || !characterId) {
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
        { error: 'API key not configured' },
        { status: 400 }
      )
    }

    // Get character with existing images
    const character = await prisma.character.findUnique({
      where: { id: characterId },
      include: { novel: true, images: true },
    })

    if (!character) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      )
    }

    // Verify the character belongs to the user's novel
    if (character.novel.userId !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      )
    }

    // Decrypt ZenMux key
    const zenmuxKey = decrypt(
      user.apiKeys.zenmuxKeyEncrypted,
      user.apiKeys.zenmuxKeyIV
    )

    // Get image API provider
    const imageProvider = (user.apiKeys.imageApiProvider || 'gemini-3.1-flash') as ImageProvider

    // Update character status
    await prisma.character.update({
      where: { id: characterId },
      data: { status: 'GENERATING' },
    })

    try {
      const physicalAppearance = JSON.parse(character.physicalAppearance as string || '{}')

      // Generate or reuse consistency seed
      let consistencySeed = character.consistencySeed
      if (!consistencySeed) {
        consistencySeed = generateConsistencySeed({
          name: character.name,
          role: character.role,
          description: character.description,
          physicalAppearance,
        })
      }

      // Build prompt - use consistent prompt if there are existing images
      const characterData = {
        name: character.name,
        role: character.role,
        description: character.description,
        physicalAppearance,
        clothing: character.clothing || undefined,
        accessories: character.accessories || undefined,
      }

      const prompt = character.images.length > 0
        ? constructConsistentImagePrompt(characterData, style, character.images, {
            additionalDescription,
          })
        : constructImagePrompt(characterData, style)

      // Generate image
      const generator = createImageGenerator({
        provider: imageProvider,
        apiKey: zenmuxKey,
      })

      const result = await generator.generate(characterData, style)

      // Save image to database with consistency seed
      const image = await prisma.image.create({
        data: {
          id: nanoid(),
          characterId: character.id,
          url: result.url,
          prompt,
          model: imageProvider,
          style,
          consistencySeed,
        },
      })

      // Update character status and save consistency seed
      await prisma.character.update({
        where: { id: characterId },
        data: {
          status: 'COMPLETED',
          consistencySeed,
        },
      })

      return NextResponse.json({
        success: true,
        image: {
          id: image.id,
          url: image.url,
        },
      })
    } catch (error) {
      console.error(`Error generating image for ${character.name}:`, error)

      await prisma.character.update({
        where: { id: characterId },
        data: { status: 'FAILED' },
      })

      throw error
    }
  } catch (error) {
    console.error('Error in single image generation:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate image' },
      { status: 500 }
    )
  }
}